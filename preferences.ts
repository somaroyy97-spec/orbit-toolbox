import { tools } from "./registry";
import { title } from "./language";

const accents = ["Orbit", "Marine", "Forest", "Berry"];
export function applyAccent() {
  const saved = localStorage.getItem("orbit.accent") || "Orbit";
  document.documentElement.dataset.accent = accents.includes(saved)
    ? saved
    : "Orbit";
}
export function orderIds() {
  const ids = tools.map((_, i) => i);
  try {
    const list = JSON.parse(localStorage.getItem("orbit.order") || "[]");
    if (
      Array.isArray(list) &&
      list.length === ids.length &&
      ids.every((i) => list.includes(i))
    )
      return list as number[];
  } catch {}
  return ids;
}
export function arrange(a: number, b: number) {
  const ids = orderIds();
  const from = ids.indexOf(a),
    to = ids.indexOf(b);
  if (from < 0 || to < 0) return;
  ids.splice(from, 1);
  ids.splice(to, 0, a);
  localStorage.setItem("orbit.order", JSON.stringify(ids));
}
export function preferences(body: HTMLElement, render: () => void) {
  const section = document.createElement("div");
  section.className = "prefs";
  section.innerHTML =
    '<label>Accent<select id="accent"></select></label><details><summary>Arrange tools & shortcuts</summary><p>Drag a card within a category, or move it here. Assign Alt + 1 through Alt + 9 to your most-used tools.</p><label>Tool<select id="which"></select></label><div class="line"><button id="earlier">Move up</button><button id="laterTool">Move down</button><select id="slot" aria-label="Keyboard shortcut"><option value="">No shortcut</option></select></div><button id="resetOrder">Reset order</button></details><details><summary>Sync preferences</summary><p>Save a copy to a cloud-synced folder, then load it on another device. Includes layout, language, favorites and shortcuts only. Import replaces these preferences and reloads Orbit.</p><div class="line"><button id="savePrefs">Export</button><button id="loadPrefs">Import</button></div><small role="status"></small></details>';
  body.append(section);
  const get = (s: string) => section.querySelector<HTMLSelectElement>("#" + s)!;
  const accent = get("accent"),
    which = get("which"),
    slot = get("slot");
  accents.forEach((a) => accent.add(new Option(a, a)));
  accent.value = document.documentElement.dataset.accent || "Orbit";
  accent.onchange = () => {
    localStorage.setItem("orbit.accent", accent.value);
    applyAccent();
  };
  for (let i = 1; i <= 9; i++) slot.add(new Option("Alt + " + i, String(i)));
  const sync = () => {
    slot.value =
      Array.from({ length: 9 }, (_, i) => String(i + 1)).find(
        (s) => localStorage.getItem("orbit.key." + s) === which.value,
      ) || "";
  };
  const fill = () => {
    const prev = which.value;
    which.replaceChildren();
    const ids = orderIds();
    for (const g of new Set(tools.map((t) => t[1])))
      ids
        .filter((i) => tools[i][1] === g)
        .forEach((i) =>
          which.add(new Option(title(i, tools[i][0]), String(i))),
        );
    if (prev) which.value = prev;
    sync();
  };
  fill();
  which.onchange = sync;
  slot.onchange = () => {
    for (let i = 1; i <= 9; i++)
      if (localStorage.getItem("orbit.key." + i) === which.value)
        localStorage.removeItem("orbit.key." + i);
    if (slot.value)
      localStorage.setItem("orbit.key." + slot.value, which.value);
  };
  function move(by: number) {
    const id = Number(which.value);
    const target = which.options[which.selectedIndex + by];
    if (!target || tools[Number(target.value)][1] !== tools[id][1]) return;
    arrange(id, Number(target.value));
    fill();
    render();
  }
  get("earlier").onclick = () => move(-1);
  get("laterTool").onclick = () => move(1);
  get("resetOrder").onclick = () => {
    localStorage.removeItem("orbit.order");
    fill();
    render();
  };
  const keys = [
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
  get("savePrefs").onclick = () => {
    const data = Object.fromEntries(
      keys.map((k) => [k, localStorage.getItem(k)]),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 4, data })], {
        type: "application/json",
      }),
    );
    a.download = "Orbit-settings.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  };
  get("loadPrefs").onclick = () => {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".json";
    picker.onchange = async () => {
      try {
        const file = picker.files![0];
        if (file.size > 16000) throw Error();
        const { version, data } = JSON.parse(await file.text());
        if (version !== 4 || !data) throw Error();
        for (const k of keys) {
          const value = data[k];
          if (value === null) continue;
          if (typeof value !== "string") throw Error();
          if (k === "favorites" || k === "orbit.order") {
            const ids = JSON.parse(value);
            if (
              !Array.isArray(ids) ||
              ids.length > 65 ||
              new Set(ids).size !== ids.length ||
              !ids.every((i) => Number.isInteger(i) && i >= 0 && i < 65) ||
              (k === "orbit.order" && ids.length !== 65)
            )
              throw Error();
          } else if (k.startsWith("orbit.key.")) {
            if (!/^\d{1,2}$/.test(value) || Number(value) >= 65) throw Error();
          } else if (
            !(
              {
                "orbit.lang": ["en", "bn", "hi"],
                "orbit.accent": accents,
                theme: ["light", "dark"],
              } as Record<string, string[]>
            )[k]?.includes(value) &&
            !["0", "1"].includes(value)
          )
            throw Error();
        }
        if (!confirm("Replace your dashboard preferences and reload Orbit?"))
          return;
        for (const k of keys)
          if (data[k] === null) localStorage.removeItem(k);
          else localStorage.setItem(k, data[k]);
        location.reload();
      } catch {
        section.querySelector("small")!.textContent =
          "Choose a valid Orbit settings file.";
      }
    };
    picker.click();
  };
}
export function tour(body: HTMLElement) {
  const steps = [
    [
      "Find your tools",
      "Press Ctrl + K or ⌘ + K to search. Star a tool to keep it in Favorites. Drag cards within a category to reorder them.",
    ],
    [
      "Keep working on a file",
      "Drop a PDF or photo on the dashboard. Use Continue with after processing to send a single output to the next tool.",
    ],
    [
      "Batch work",
      "Choose Queue to save files on this device. Orbit processes one at a time while open. Reopen Orbit to restart unfinished work. Remove saved files when finished.",
    ],
    [
      "Make it yours",
      "Customize the accent, language and shortcuts. Private mode stops recent activity and diagnostics, and pauses saved jobs.",
    ],
  ];
  let index = 0;
  function step() {
    body.innerHTML =
      '<div class="tour"><small>ORBIT 4.0 · ' +
      (index + 1) +
      " / 4</small><h3>" +
      steps[index][0] +
      "</h3><p>" +
      steps[index][1] +
      '</p><div class="line"><button>Back</button><button class="primary">' +
      (index === 3 ? "Done" : "Next") +
      "</button></div></div>";
    const [prev, next] = body.querySelectorAll("button");
    prev.disabled = index === 0;
    prev.onclick = () => {
      index--;
      step();
    };
    next.onclick = () => {
      if (++index === 4) body.closest("dialog")?.close();
      else step();
    };
  }
  step();
}
export function report(event: string) {
  if (
    localStorage.getItem("orbit.private") === "1" ||
    localStorage.getItem("orbit.diagnostics") !== "1" ||
    navigator.doNotTrack === "1"
  )
    return;
  fetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event }),
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    signal: AbortSignal.timeout(4500),
  }).catch(() => {});
}
