import { createHash } from "node:crypto";
import { BasicTracerProvider } from "@opentelemetry/sdk-trace-base";
import { SpanKind, SpanStatusCode } from "@opentelemetry/api";

const logger = {
  onStart() {},
  async shutdown() {},
  async forceFlush() {},
  onEnd(span) {
    const { traceId, spanId } = span.spanContext();
    console.log(
      JSON.stringify({
        event: span.name,
        traceId,
        spanId,
        durationMs: Math.round(
          span.duration[0] * 1000 + span.duration[1] / 1e6,
        ),
        ...span.attributes,
      }),
    );
  },
};
const tracer = new BasicTracerProvider({ spanProcessors: [logger] }).getTracer(
  "orbit.weather",
);
const endpoint = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const cache = new Map(),
  limits = new Map(),
  pending = new Map(),
  samples = [];
let failures = 0,
  openUntil = 0,
  redisUntil = 0;
const hash = (s) => createHash("sha256").update(s).digest("hex");
function put(map, key, value, limit) {
  if (map.size >= limit) map.delete(map.keys().next().value);
  map.set(key, value);
}
async function redis(...commands) {
  if (!endpoint?.startsWith("https://") || !token || Date.now() < redisUntil)
    return;
  try {
    const res = await fetch(endpoint + "/pipeline", {
      method: "POST",
      headers: {
        authorization: "Bearer " + token,
        "content-type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: AbortSignal.timeout(900),
      redirect: "error",
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (data.some((x) => x.error)) throw Error();
    return data.map((x) => x.result);
  } catch {
    redisUntil = Date.now() + 30000;
    console.warn(JSON.stringify({ event: "redis.unavailable" }));
  }
}
async function forecast(city) {
  const signal = AbortSignal.timeout(8500);
  async function read(url) {
    const res = await fetch(url, { signal, redirect: "error" });
    if (!res.ok) throw Error();
    return res.json();
  }
  const places = await read(
    "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
      encodeURIComponent(city),
  );
  const place = places.results?.[0];
  if (!place) return null;
  const query = new URLSearchParams({
    latitude: place.latitude,
    longitude: place.longitude,
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m",
    daily:
      "temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    forecast_days: "15",
    timezone: "auto",
  });
  const { current, daily } = await read(
    "https://api.open-meteo.com/v1/forecast?" + query,
  );
  if (!current || !daily?.time?.length) throw Error();
  return {
    place: { name: place.name, country: place.country },
    current,
    daily,
  };
}
async function lookup(city, key) {
  try {
    const data = await forecast(city);
    failures = 0;
    const ttl = data ? 600 : 60;
    put(cache, key, { data, until: Date.now() + ttl * 1000 }, 128);
    await redis(["SET", key, JSON.stringify(data), "EX", ttl]);
    return data;
  } catch (err) {
    if (++failures >= 4) {
      openUntil = Date.now() + 30000;
      failures = 0;
    }
    throw err;
  } finally {
    pending.delete(key);
  }
}
export async function POST(req) {
  const span = tracer.startSpan("weather.request", { kind: SpanKind.SERVER });
  const start = performance.now();
  function end(status, payload, headers = {}) {
    const ms = Math.round(performance.now() - start);
    samples.push(ms);
    if (samples.length > 100) samples.shift();
    const p95 = [...samples].sort((a, b) => a - b)[
      Math.ceil(samples.length * 0.95) - 1
    ];
    span.setAttributes({ status, p95Ms: p95, samples: samples.length });
    if (status >= 500) span.setStatus({ code: SpanStatusCode.ERROR });
    span.end();
    return Response.json(payload, {
      status,
      headers: {
        "cache-control": "no-store",
        "server-timing": "weather;dur=" + ms,
        ...headers,
      },
    });
  }
  try {
    if (
      !req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length")) > 1024
    )
      return end(400, { error: "Invalid request." });
    const { city, page = 1 } = (await req.json().catch(() => ({}))) || {};
    if (
      typeof city !== "string" ||
      !city.trim() ||
      city.length > 80 ||
      !Number.isInteger(page) ||
      page < 1 ||
      page > 3
    )
      return end(400, { error: "Enter a city and a valid page." });
    const now = Date.now(),
      windowId = Math.floor(now / 60000);
    const ip = (
      req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-forwarded-for") ||
      "local"
    ).split(",")[0];
    const bucket = "orbit:limit:" + hash(windowId + ":" + ip);
    const key = "orbit:weather:v1:" + hash(city.trim().toLowerCase());
    const attempts = (limits.get(bucket) || 0) + 1;
    put(limits, bucket, attempts, 4096);
    const blocked = () =>
      end(
        429,
        { error: "Too many forecasts. Try again in a minute." },
        { "retry-after": "60" },
      );
    if (attempts > 30) return blocked();
    const hit = cache.get(key);
    const local = hit && hit.until > now;
    const shared = await redis(
      ["INCR", bucket],
      ["EXPIRE", bucket, 65],
      ...(local ? [] : [["GET", key]]),
    );
    if (shared?.[0] > 30) return blocked();
    let data;
    if (local) {
      span.setAttribute("cache", "memory");
      data = hit.data;
    } else if (shared?.[2]) {
      span.setAttribute("cache", "redis");
      data = JSON.parse(shared[2]);
    } else {
      span.setAttribute("cache", pending.has(key) ? "joined" : "miss");
      if (!pending.has(key)) {
        if (openUntil > Date.now() || pending.size >= 32) throw Error();
        pending.set(key, lookup(city.trim(), key));
      }
      data = await pending.get(key);
    }
    if (!data) return end(404, { error: "No city found." });
    const offset = (page - 1) * 5;
    const daily = Object.fromEntries(
      Object.entries(data.daily).map(([field, days]) => [
        field,
        days.slice(offset, offset + 5),
      ]),
    );
    return end(200, {
      ...data,
      daily,
      page,
      pages: Math.ceil(data.daily.time.length / 5),
    });
  } catch {
    return end(503, { error: "Forecast unavailable. Try again shortly." });
  }
}
