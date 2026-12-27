// Run only in Vercel production builds. No user records are read or modified.
const { randomBytes } = require("node:crypto");
async function check() {
  if (process.env.VERCEL_ENV !== "production") return;
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    throw Error("Missing production sync storage");
  const { POST } = await import("./api/sync.mjs");
  const token = randomBytes(32).toString("hex");
  const op = async (action, data, version) => {
    const response = await POST(
      new Request("https://orbit.invalid/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, token, data, version }),
      }),
    );
    if (!response.ok)
      throw Error(
        "Cloud check failed during " + action + " (" + response.status + ")",
      );
    return response.json();
  };
  const sample = randomBytes(128).toString("base64");
  let entry = await op("create", sample);
  try {
    const value = await op("read");
    if (value.data !== sample || value.version !== entry.version)
      throw Error("Cloud read mismatch");
    entry = await op(
      "write",
      randomBytes(128).toString("base64"),
      value.version,
    );
  } finally {
    await op("delete", undefined, entry.version);
  }
  console.log("Orbit private storage verified");
}
check().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
