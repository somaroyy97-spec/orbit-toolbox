import { tr } from "./language";
export const keys = [
  "favorites",
  "orbit.order",
  "orbit.accent",
  "theme",
  "orbit.lang",
  "orbit.compact",
  "orbit.expand",
  "orbit.hideRecent",
  ...Array.from({ length: 9 }, (_, i) => "orbit.key." + (i + 1)),
];
type Data = Record<string, string | null>;
type Link = { code: string; version: string; base: Data };
const key = "orbit.link.v1";
const read = () =>
  JSON.parse(localStorage.getItem(key) || "null") as Link | null;
const snapshot = () =>
  Object.fromEntries(keys.map((k) => [k, localStorage.getItem(k)]));
const isPrivate = () => localStorage.getItem("orbit.private") === "1";
const blocked = () => isPrivate() || !navigator.onLine;
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const base64 = (b: Uint8Array) => btoa(String.fromCharCode(...b));
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
export function validate(data: Data) {
  for (const k of keys) {
    const v = data[k];
    if (v === null) continue;
    if (typeof v !== "string") throw Error();
    if (k === "favorites" || k === "orbit.order") {
      const ids = JSON.parse(v);
      if (
        !Array.isArray(ids) ||
        ids.length > 65 ||
        new Set(ids).size !== ids.length ||
        !ids.every((i) => Number.isInteger(i) && i >= 0 && i < 65) ||
        (k === "orbit.order" && ids.length !== 65)
      )
        throw Error();
    } else if (k.startsWith("orbit.key.")) {
      if (!/^\d{1,2}$/.test(v) || Number(v) >= 65) throw Error();
    } else if (
      !(
        (
          {
            "orbit.lang": ["en", "bn", "hi"],
            "orbit.accent": ["Orbit", "Marine", "Forest", "Berry"],
            theme: ["light", "dark"],
          } as Record<string, string[]>
        )[k] || ["0", "1"]
      ).includes(v)
    )
      throw Error();
  }
  return data;
}
function apply(data: Data) {
  validate(data);
  for (const k of keys)
    if (data[k] === null) localStorage.removeItem(k);
    else localStorage.setItem(k, data[k]!);
  dispatchEvent(new Event("orbit-synced"));
}
async function request(
  code: string,
  action: string,
  data?: Data,
  version?: string,
) {
  if (blocked() || !/^[-_A-Za-z0-9]{43}$/.test(code)) throw Error();
  const raw = bytes(code.replaceAll("-", "+").replaceAll("_", "/") + "=");
  if (raw.length !== 32) throw Error();
  const token = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", raw)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
  const aes = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
  const iv = random(12);
  const payload = data
    ? base64(
        new Uint8Array([
          ...iv,
          ...new Uint8Array(
            await crypto.subtle.encrypt(
              { name: "AES-GCM", iv },
              aes,
              new TextEncoder().encode(JSON.stringify(validate(data))),
            ),
          ),
        ]),
      )
    : undefined;
  if (blocked()) throw Error();
  const response = await fetch("/api/sync", {
    method: "POST",
    body: JSON.stringify({ token, action, version, data: payload }),
    headers: { "content-type": "application/json" },
    credentials: "omit",
    cache: "no-store",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(12500),
  });
  if (!response.ok) throw Error(String(response.status));
  const r = await response.json();
  if (action === "delete") return;
  if (!r.version || typeof r.version !== "string") throw Error();
  if (action === "read") {
    const encrypted = bytes(r.data);
    const clear = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: encrypted.slice(0, 12) },
      aes,
      encrypted.slice(12),
    );
    data = validate(JSON.parse(new TextDecoder().decode(clear)));
  }
  return { code, base: data!, version: r.version };
}
const connected = () => tr("Sync on", "সিঙ্ক চালু", "सिंक चालू");
const paused = () => tr("Sync paused", "সিঙ্ক বন্ধ আছে", "सिंक रुका है");
const retry = () =>
  tr(
    "Could not sync. Check the code or connection.",
    "সিঙ্ক হয়নি। কোড বা সংযোগ দেখুন।",
    "सिंक नहीं हुआ। कोड या कनेक्शन जाँचें।",
  );
let busy = false,
  status = "",
  last = 0;
function note(s: string) {
  status = s;
  const output = document.getElementById("syncStatus");
  if (output) output.textContent = s;
}
async function update(force = false) {
  const link = read();
  if (!link || busy) return;
  if (blocked()) {
    note(paused());
    return;
  }
  const here = snapshot();
  if (
    !force &&
    JSON.stringify(here) === JSON.stringify(link.base) &&
    Date.now() - last < 300000
  )
    return;
  busy = true;
  last = Date.now();
  try {
    const remote = (await request(link.code, "read"))!;
    if (read()?.code !== link.code || blocked()) return;
    const local = snapshot(),
      merged = { ...remote.base };
    for (const k of keys)
      if (local[k] !== link.base[k]) {
        if (k === "favorites" && remote.base[k] !== link.base[k]) {
          const ids = (v: string | null) => JSON.parse(v || "[]") as number[];
          const before = ids(link.base[k]),
            ours = ids(local[k]),
            theirs = ids(remote.base[k]);
          merged[k] = JSON.stringify(
            [...new Set([...ours, ...theirs])].filter(
              (i) =>
                !before.includes(i) || (ours.includes(i) && theirs.includes(i)),
            ),
          );
        } else merged[k] = local[k];
      }
    const next = keys.every((k) => merged[k] === remote.base[k])
      ? remote
      : (await request(link.code, "write", merged, remote.version))!;
    if (read()?.code !== link.code || blocked()) return;
    const current = snapshot();
    const savedLink = JSON.stringify(next);
    for (const k of keys) if (current[k] !== local[k]) merged[k] = current[k];
    localStorage.setItem(key, savedLink);
    if (keys.some((k) => current[k] !== merged[k])) apply(merged);
    note(connected() + " · " + new Date().toLocaleTimeString());
  } catch (e) {
    if (e instanceof Error && e.message === "404") {
      localStorage.removeItem(key);
      note(tr("Cloud copy deleted", "ক্লাউড কপি মুছে গেছে", "क्लाउड कॉपी हट गई"));
    } else note(retry());
  } finally {
    busy = false;
  }
}
export function startSync() {
  if (read()) void update(true);
  setInterval(() => {
    if (document.visibilityState === "visible" && localStorage.getItem(key))
      void update();
  }, 5000);
  addEventListener("online", () => void update(true));
  addEventListener("offline", () => note(paused()));
  addEventListener("focus", () => {
    if (Date.now() - last > 30000) void update(true);
  });
}
export function showSync(container: HTMLElement) {
  container.innerHTML =
    '<summary>Cloud sync</summary><p>Automatically sync favorites, order, shortcuts, language and theme. Files and expenses stay on this device. Anyone with your code can read, change or delete these settings.</p><div class="cloudControls"></div><small id="syncStatus" role="status"></small>';
  const controls = container.querySelector<HTMLDivElement>(".cloudControls")!;
  const link = read();
  function button(label: string, fn: () => Promise<void>) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = async () => {
      if (busy) return;
      b.disabled = true;
      try {
        await fn();
      } catch {
        note(retry());
      } finally {
        b.disabled = false;
      }
    };
    controls.append(b);
  }
  async function change(action: string, code: string) {
    busy = true;
    try {
      const result = await request(
        code,
        action,
        action === "create" ? snapshot() : undefined,
        link?.version,
      );
      if (isPrivate()) return;
      if (action === "delete") localStorage.removeItem(key);
      else {
        localStorage.setItem(key, JSON.stringify(result));
        if (action === "read") apply(result!.base);
      }
      status = "";
      last = Date.now();
      showSync(container);
    } finally {
      busy = false;
    }
  }
  if (isPrivate()) {
    note(paused());
    return;
  }
  const input = document.createElement("input");
  input.type = "password";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.ariaLabel = "Sync code";
  if (!link) {
    button("Enable cloud sync", async () =>
      change(
        "create",
        base64(random(32))
          .replaceAll("+", "-")
          .replaceAll("/", "_")
          .slice(0, 43),
      ),
    );
    input.placeholder = tr(
      "Code from another device",
      "অন্য ডিভাইসের কোড",
      "दूसरे डिवाइस का कोड",
    );
    controls.append(input);
    button("Connect this device", async () => {
      if (
        input.value.trim() &&
        confirm(
          tr(
            "Replace this device’s preferences with the cloud copy?",
            "এই ডিভাইসের সেটিংস ক্লাউড কপি দিয়ে বদলাবেন?",
            "इस डिवाइस की सेटिंग्स को क्लाउड कॉपी से बदलें?",
          ),
        )
      )
        await change("read", input.value.trim());
    });
    note(status);
    return;
  }
  button("Copy sync code", async () => {
    await navigator.clipboard.writeText(link.code);
    note(
      tr(
        "Copied. Keep the code private.",
        "কপি হয়েছে। কোড গোপন রাখুন।",
        "कॉपी हुआ। कोड निजी रखें।",
      ),
    );
  });
  button("Sync now", async () => update(true));
  button("Disconnect", async () => {
    localStorage.removeItem(key);
    status = "";
    showSync(container);
  });
  button("Delete cloud copy", async () => {
    if (
      confirm(
        tr(
          "Delete the shared settings for all devices?",
          "সব ডিভাইসের ক্লাউড সেটিংস মুছবেন?",
          "सभी डिवाइस की क्लाउड सेटिंग्स हटाएँ?",
        ),
      )
    )
      await change("delete", link.code);
  });
  note(status || connected());
}
