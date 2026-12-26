import { setTimeout as wait } from "node:timers/promises";
import { pathToFileURL } from "node:url";

export async function checkRelease(env, request = fetch, pause = wait) {
  const {
    VERCEL_TOKEN: token,
    VERCEL_PROJECT_ID: project,
    VERCEL_TEAM_ID: team,
    DEPLOYMENT_ID: current,
    PREVIOUS_DEPLOYMENT_ID: previous,
  } = env;
  if (
    !token ||
    !/^prj_\w+$/.test(project) ||
    !/^team_\w+$/.test(team) ||
    ![current, previous].every((x) => /^dpl_\w+$/.test(x)) ||
    current === previous
  )
    throw Error("Missing or invalid release configuration");
  async function api(path, method = "GET") {
    const response = await request(
      "https://api.vercel.com" + path + "?teamId=" + team,
      {
        method,
        headers: { Authorization: "Bearer " + token },
        redirect: "error",
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok)
      throw Error("Vercel control plane error " + response.status);
    if (method === "GET") return response.json();
  }
  const live = async () => {
    const info = await api("/v9/projects/" + project);
    if (info.targets?.production?.id !== current)
      throw Error("Production changed. Aborting release check.");
    return info;
  };
  const info = await live();
  const host =
    info.targets.production.alias?.find(
      (a) => a === info.name + ".vercel.app",
    ) || info.targets.production.alias?.find((a) => a.endsWith(".vercel.app"));
  if (!host || !/^[-a-z0-9]+\.vercel\.app$/.test(host))
    throw Error("Missing production alias");
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const probe = (path, options = {}) =>
        request("https://" + host + path, {
          ...options,
          cache: "no-store",
          redirect: "error",
          signal: AbortSignal.timeout(8000),
        });
      const [home, js, weather] = await Promise.all([
        probe("/"),
        probe("/main.js"),
        probe("/api/weather", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: "{}",
        }),
      ]);
      if (
        home.ok &&
        (await home.text()).includes('id="launch"') &&
        js.ok &&
        js.headers.get("content-type")?.includes("javascript") &&
        (await js.text()).length > 1000 &&
        weather.status === 400 &&
        (await weather.json()).error
      )
        return "healthy";
    } catch {}
    if (attempt < 2) await pause(10000);
  }
  const target = await api("/v13/deployments/" + previous);
  if (
    target.projectId !== project ||
    target.target !== "production" ||
    target.readyState !== "READY"
  )
    throw Error("Invalid rollback target");
  await live();
  await api("/v1/projects/" + project + "/rollback/" + previous, "POST");
  return "rollback requested";
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const status = await checkRelease(process.env);
  console.log(status);
  if (status !== "healthy") process.exitCode = 1;
}
