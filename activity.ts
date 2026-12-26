import { report } from "./preferences";
const logKey = "orbit.activity";
type Entry = { tool: string; time: number; format?: string; size?: number };
export const privateMode = () => localStorage.getItem("orbit.private") === "1";
export function activity(): Entry[] {
  try {
    const data = JSON.parse(localStorage.getItem(logKey) || "[]");
    return privateMode() || !Array.isArray(data)
      ? []
      : data
          .filter(
            (e) =>
              typeof e?.tool === "string" &&
              Number.isFinite(e.time) &&
              Date.now() - e.time < 7 * 86400000,
          )
          .slice(0, 60);
  } catch {
    return [];
  }
}
export function clearActivity() {
  localStorage.removeItem(logKey);
  dispatchEvent(new Event("orbit-activity"));
}
export function record(tool: string, file?: string, size?: number) {
  if (privateMode()) return;
  const format = file
    ? file
        .split(".")
        .pop()
        ?.replace(/[^a-z0-9]/gi, "")
        .toUpperCase()
        .slice(0, 8) || "FILE"
    : undefined;
  const entries = activity().filter(
    (e) => format || e.format || e.tool !== tool,
  );
  if (tool) entries.unshift({ tool, time: Date.now(), format, size });
  try {
    localStorage.setItem(logKey, JSON.stringify(entries.slice(0, 60)));
  } catch {
    return;
  }
  dispatchEvent(new Event("orbit-activity"));
}
export function tap() {
  if (
    localStorage.getItem("orbit.haptic") === "1" &&
    navigator.userActivation?.isActive
  )
    navigator.vibrate?.(12);
}
export function fault(kind: string) {
  report(kind);
  if (privateMode()) return;
  try {
    const k = "orbit.errors." + kind;
    localStorage.setItem(k, String(1 + Number(localStorage.getItem(k) || 0)));
  } catch {}
}
