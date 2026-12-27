import { get, put, del } from "@vercel/blob";
import { createHash } from "node:crypto";

const counts = new Map();
let minute = -1;
function limit(request) {
  const now = Math.floor(Date.now() / 60000);
  if (now !== minute) {
    minute = now;
    counts.clear();
  }
  const addr =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-forwarded-for") ||
    "local";
  const n = counts.get(addr) || 0;
  if (n >= 45 || counts.size >= 4096) return true;
  counts.set(addr, n + 1);
  return false;
}
const respond = (status, payload = {}) =>
  Response.json(payload, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
export function handler(storage) {
  return async (request) => {
    if (limit(request)) return respond(429);
    if (
      !request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 6200
    )
      return respond(400);
    if (
      request.headers.get("sec-fetch-site") &&
      request.headers.get("sec-fetch-site") !== "same-origin"
    )
      return respond(403);
    const body = await request.json().catch(() => null);
    if (!body || typeof body.token !== "string" || !/^\w{64}$/.test(body.token))
      return respond(400);
    const path =
      "preferences/" +
      createHash("sha256").update(body.token).digest("hex") +
      ".bin";
    try {
      const signal = AbortSignal.timeout(9000);
      if (body.action === "read") {
        const value = await storage.get(path, {
          access: "private",
          useCache: false,
          abortSignal: signal,
        });
        if (!value) return respond(404);
        const version = value.blob.etag;
        return respond(200, {
          version,
          data: await new Response(value.stream).text(),
        });
      }
      if (
        body.action !== "create" &&
        (typeof body.version !== "string" ||
          !body.version ||
          body.version.length > 150 ||
          /[\r\n*]/.test(body.version))
      )
        return respond(400);
      if (body.action === "delete") {
        await storage.del(path, { ifMatch: body.version, abortSignal: signal });
        return respond(200);
      }
      if (
        !["create", "write"].includes(body.action) ||
        typeof body.data !== "string" ||
        !/^[a-zA-Z0-9+/=]{40,5500}$/.test(body.data)
      )
        return respond(400);
      const result = await storage.put(path, body.data, {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/octet-stream",
        abortSignal: signal,
        ...(body.action === "write"
          ? { ifMatch: body.version }
          : { allowOverwrite: false }),
      });
      return respond(200, { version: result.etag });
    } catch (error) {
      if (
        error?.name === "BlobPreconditionFailedError" ||
        /precondition|already exists/i.test(error?.message || "")
      )
        return respond(409);
      return respond(503);
    }
  };
}
export const POST = handler({ get, put, del });
