import assert from "node:assert/strict";
import { test } from "node:test";
delete process.env.UPSTASH_REDIS_REST_URL;
const { POST } = await import("./api/weather.mjs");
const request = (city, page = 1, ip = "test") =>
  POST(
    new Request("https://example.org/api/weather", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-vercel-forwarded-for": ip,
      },
      body: JSON.stringify({ city, page }),
    }),
  );
test("forecast validation, shared work, pagination, throttling and outage", async (t) => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  const logs = [];
  t.mock.method(console, "log", (s) => logs.push(JSON.parse(s)));
  const calls = t.mock.method(globalThis, "fetch", async (url) => {
    if (url.includes("Outage")) return new Response("", { status: 503 });
    if (url.includes("MissingCity")) return Response.json({});
    if (url.includes("geocoding"))
      return Response.json({
        results: [
          { name: "TestCity", country: "IN", latitude: 1, longitude: 1 },
        ],
      });
    return Response.json({
      current: {},
      daily: { time: Array.from({ length: 15 }, (_, i) => i) },
    });
  });
  assert.equal((await request("", 1)).status, 400);
  assert.equal((await request("TestCity", 4)).status, 400);
  const results = await Promise.all([
    request("TestCity"),
    request("TestCity", 2),
  ]);
  assert.deepEqual((await results[1].json()).daily.time, [5, 6, 7, 8, 9]);
  assert.deepEqual(
    (await (await request("TestCity", 3)).json()).daily.time,
    [10, 11, 12, 13, 14],
  );
  assert.equal(calls.mock.calls.length, 2);
  assert.equal((await request("MissingCity")).status, 404);
  const now = Date.now();
  t.mock.method(Date, "now", () => now);
  for (let i = 0; i < 30; i++)
    assert.equal((await request("TestCity", 1, "busy")).status, 200);
  assert.equal((await request("TestCity", 1, "busy")).status, 429);
  for (let i = 0; i < 5; i++)
    assert.equal((await request("Outage" + i)).status, 503);
  assert.equal(calls.mock.calls.length, 7);
  assert.ok(
    logs.every(
      (x) =>
        x.traceId.length === 32 &&
        x.p95Ms >= 0 &&
        !JSON.stringify(x).includes("TestCity"),
    ),
  );
});

test("Redis pipeline serves a shared hit without contacting the forecast provider", async (t) => {
  process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.org";
  process.env.UPSTASH_REDIS_REST_TOKEN = "test-only";
  const api = await import("./api/weather.mjs?shared");
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  const calls = t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "https://redis.example.org/pipeline");
    assert.equal(options.headers.authorization, "Bearer test-only");
    assert.deepEqual(
      JSON.parse(options.body).map((c) => c[0]),
      ["INCR", "EXPIRE", "GET"],
    );
    return Response.json([
      { result: 1 },
      { result: 1 },
      { result: JSON.stringify({ daily: { time: [1, 2, 3, 4, 5, 6] } }) },
    ]);
  });
  const res = await api.POST(
    new Request("https://example.org/api/weather", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ city: "SharedCity", page: 2 }),
    }),
  );
  assert.equal(calls.mock.calls.length, 1);
  assert.deepEqual((await res.json()).daily.time, [6]);
});

import { checkRelease } from "./release-check.mjs";
test("release check rolls back only after repeated failures and guards newer releases", async () => {
  const env = {
    VERCEL_TOKEN: "fake",
    VERCEL_PROJECT_ID: "prj_test",
    VERCEL_TEAM_ID: "team_test",
    DEPLOYMENT_ID: "dpl_new",
    PREVIOUS_DEPLOYMENT_ID: "dpl_old",
  };
  let probes = 0,
    rollbacks = 0,
    changed = false,
    healthy = false;
  const mock = async (url, options) => {
    if (url.includes("/v9/projects"))
      return Response.json({
        name: "orbit",
        targets: {
          production: {
            id: changed ? "dpl_other" : "dpl_new",
            alias: ["orbit.vercel.app"],
          },
        },
      });
    if (url.includes("/v13/"))
      return Response.json({
        projectId: "prj_test",
        target: "production",
        readyState: "READY",
      });
    if (url.includes("/rollback/dpl_old")) {
      assert.equal(options.method, "POST");
      rollbacks++;
      return new Response();
    }
    if (url.endsWith("main.js"))
      return new Response("x".repeat(1500), {
        headers: { "content-type": "application/javascript" },
      });
    if (url.endsWith("weather"))
      return Response.json({ error: "Invalid" }, { status: 400 });
    probes++;
    return new Response(healthy ? 'id="launch"' : "");
  };
  assert.equal(
    await checkRelease(env, mock, async () => {}),
    "rollback requested",
  );
  assert.equal(probes, 3);
  healthy = true;
  assert.equal(await checkRelease(env, mock), "healthy");
  healthy = false;
  await assert.rejects(
    checkRelease(env, mock, async () => {
      changed = true;
    }),
    /Production changed/,
  );
  assert.equal(rollbacks, 1);
});
test("diagnostics accept only predefined categories and discard extra fields", async (t) => {
  const events = await import("./api/events.mjs");
  const logs = [];
  t.mock.method(console, "log", (line) => logs.push(JSON.parse(line)));
  const send = (data) =>
    events.POST(
      new Request("https://example.com/api/events", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
  assert.equal((await send({ event: "unsupported" })).status, 400);
  assert.equal(
    (await send({ event: "launch", file: "private.pdf" })).status,
    204,
  );
  assert.deepEqual(logs, [{ event: "orbit.launch", version: 4 }]);
});

test("sync endpoint scopes private blobs and rejects stale writes", async () => {
  const { handler } = await import("./api/sync.mjs");
  let data, version;
  const check = (path, options) => {
    assert.match(path, /^preferences\/[a-f0-9]{64}\.bin$/);
    if (options.ifMatch && options.ifMatch !== version)
      throw Error("Precondition failed");
  };
  const api = handler({
    async put(path, text, options) {
      check(path, options);
      assert.equal(options.access, "private");
      data = text;
      version = version ? "v2" : "v1";
      return { etag: version };
    },
    async get(path, options) {
      check(path, options);
      assert.equal(options.useCache, false);
      return data
        ? { blob: { etag: version }, stream: new Response(data).body }
        : null;
    },
    async del(path, options) {
      check(path, options);
      data = null;
    },
  });
  const send = (body) =>
    api(
      new Request("https://example.org/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "c".repeat(64), ...body }),
      }),
    );
  const valid = "M".repeat(120);
  assert.equal((await send({ action: "create", data: "invalid" })).status, 400);
  assert.equal((await send({ action: "create", data: valid })).status, 200);
  assert.deepEqual(await (await send({ action: "read" })).json(), {
    version: "v1",
    data: valid,
  });
  assert.equal(
    (await send({ action: "write", data: valid, version: "old" })).status,
    409,
  );
  assert.equal(
    (await send({ action: "write", data: valid, version: "v1" })).status,
    200,
  );
  assert.equal((await send({ action: "delete", version: "v1" })).status, 409);
  assert.equal((await send({ action: "delete", version: "v2" })).status, 200);
  assert.equal((await send({ action: "read" })).status, 404);
});
