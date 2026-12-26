import { readdirSync, readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { checkRelease } from "./release-check.mjs";
const {
  VERCEL_TOKEN: token,
  VERCEL_TEAM_ID: team,
  VERCEL_PROJECT_ID: project,
} = process.env;
if (!token || !/^team_\w+$/.test(team) || !/^prj_\w+$/.test(project))
  throw Error("Missing Vercel settings");
async function api(path, body) {
  const res = await fetch("https://api.vercel.com" + path + "?teamId=" + team, {
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
    redirect: "error",
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) throw Error("Deployment API returned " + res.status);
  return res.json();
}
const info = await api("/v9/projects/" + project);
const before = info.targets?.production?.id;
if (info.name !== "orbit-toolbox" || !before)
  throw Error("Expected an existing Orbit production release");
const paths = [
  ...readdirSync(".").filter((f) => /\.(ts|cjs)$/.test(f)),
  "package.json",
  "package-lock.json",
  "vercel.json",
  ...["public", "api"].flatMap((dir) =>
    readdirSync(dir).map((file) => dir + "/" + file),
  ),
];
const files = paths.map((file) => ({
  file,
  data: readFileSync(file).toString("base64"),
  encoding: "base64",
}));
const deployment = await api("/v13/deployments", {
  name: info.name,
  project,
  target: "production",
  files,
});
for (let n = 0; n < 90; n++) {
  await wait(5000);
  const check = await api("/v13/deployments/" + deployment.id);
  if (["ERROR", "CANCELED"].includes(check.readyState))
    throw Error(check.readyState);
  if (check.readyState !== "READY") continue;
  const result = await checkRelease({
    ...process.env,
    DEPLOYMENT_ID: deployment.id,
    PREVIOUS_DEPLOYMENT_ID: before,
  });
  console.log(result);
  if (result !== "healthy") process.exitCode = 1;
  break;
}
if (
  (await api("/v9/projects/" + project)).targets?.production?.id !==
  deployment.id
)
  throw Error("Release not active");
