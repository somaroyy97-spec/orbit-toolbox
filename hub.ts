import { preferences, tour } from "./preferences";
import {
  activity,
  clearActivity,
  record,
  privateMode,
  tap,
  fault,
} from "./activity";
import { tr, title, lang } from "./language";
import {
  ListOrdered,
  Command,
  History,
  SlidersHorizontal,
  X,
  ArrowUpRight,
  Files,
  createElement,
} from "lucide";
const el = (id: string) => document.getElementById(id)!;
const svg = (s: any) =>
  createElement(s, { width: 18, height: 18, "stroke-width": 1.9 }).outerHTML;
const command = tr("Find a tool", "টুল খুঁজুন", "टूल खोजें"),
  historyLabel = tr("History", "ইতিহাস", "इतिहास"),
  settings = tr("Customize", "সাজান", "सेटिंग्स");
export function hub(
  tools: [string, number, string, any, string][],
  open: (id: number, files?: File[]) => void,
  render: () => void,
) {
  const panel = el("hub") as HTMLDialogElement;
  const body = el("hubBody");
  function show(name: string) {
    el("hubTitle").textContent = name;
    body.replaceChildren();
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  }
  el("hubClose").innerHTML = svg(X);
  el("hubClose").onclick = () => panel.close();
  panel.addEventListener("close", () => {
    if (!panel.open) body.replaceChildren();
  });
  panel.onclick = (e) => {
    if (e.target === panel) {
      const box = panel.getBoundingClientRect();
      if (
        e.clientX < box.left ||
        e.clientX > box.right ||
        e.clientY < box.top ||
        e.clientY > box.bottom
      )
        panel.close();
    }
  };
  const recent = () =>
    activity()
      .filter((e) => !e.format)
      .map((e) => tools.findIndex((t) => t[0] === e.tool))
      .filter((id) => id >= 0);
  function row(id: number, files?: File[]) {
    const [name, , , shape, color] = tools[id];
    const b = document.createElement("button");
    b.className = "shortcut";
    b.style.setProperty("--c", color);
    b.innerHTML =
      svg(shape) + "<span>" + title(id, name) + "</span>" + svg(ArrowUpRight);
    b.onclick = () => {
      panel.close();
      open(id, files);
    };
    return b;
  }
  function recentBar() {
    const bar = el("recent");
    bar.replaceChildren();
    if (localStorage.getItem("orbit.hideRecent") === "1") return;
    const ids = recent().slice(0, 4);
    if (ids.length) {
      const label = document.createElement("strong");
      label.textContent = tr("Recent", "সাম্প্রতিক", "हाल के");
      bar.append(label, ...ids.map((i) => row(i)));
    }
  }
  record("");
  recentBar();
  addEventListener("orbit-activity", recentBar);
  addEventListener("storage", recentBar);
  addEventListener("error", () => fault("script"));
  addEventListener("unhandledrejection", () => fault("promise"));
  function palette(files?: File[]) {
    show(files ? tr("Open with", "খুলুন", "इसमें खोलें") : command);
    const input = document.createElement("input"),
      list = document.createElement("div");
    input.type = "search";
    input.id = "commands";
    input.placeholder = command;
    input.ariaLabel = command;
    input.autocomplete = "off";
    list.className = "options";
    list.id = "options";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("aria-controls", "options");
    list.setAttribute("role", "listbox");
    let selected = 0;
    if (files) {
      const summary = document.createElement("p");
      summary.textContent =
        files.length +
        " file(s) · " +
        (files.reduce((a, f) => a + f.size, 0) / 1e6).toFixed(2) +
        " MB";
      body.append(summary);
    }
    body.append(input, list);
    function highlight(i: number) {
      const options = Array.from(list.querySelectorAll("button"));
      if (!options.length) return;
      selected = (i + options.length) % options.length;
      options.forEach((o, j) =>
        o.setAttribute("aria-selected", String(j === selected)),
      );
      input.setAttribute("aria-activedescendant", options[selected].id);
      options[selected].scrollIntoView({ block: "nearest" });
    }
    function filter() {
      list.replaceChildren();
      input.removeAttribute("aria-activedescendant");
      const q = input.value.toLowerCase().trim();
      for (const i of new Set([...recent(), ...tools.keys()])) {
        const [name, g, desc] = tools[i];
        if (files) {
          const pdf = files.every(
            (f) => /\.pdf$/i.test(f.name) || f.type === "application/pdf",
          );
          const photos = files.every((f) => f.type.startsWith("image/"));
          const media = files.every((f) => /^(video|audio)\//.test(f.type));
          const multi = files.length > 1;
          if (!(
            (pdf &&
              g === 6 &&
              !/^(Word|Excel|PowerPoint|HTML|JPG|Scan) to/.test(name) &&
              (!multi ||
                [
                  "Merge PDF",
                  "Organize PDF",
                  "Compare PDF",
                  "Rotate PDF",
                ].includes(name))) ||
            (photos &&
              (name === "JPG to PDF" ||
                (g === 7 &&
                  !["HTML to image", "Convert from JPG"].includes(name) &&
                  (!multi ||
                    !["Crop image", "Blur face", "Remove background"].includes(
                      name,
                    ))))) ||
            (media &&
              !multi &&
              (name !== "Convert to MP4" ||
                files[0].type.startsWith("video/")) &&
              /^Convert to MP/.test(name))
          ))
            continue;
        }
        if (
          !(name + " " + desc + " " + title(i, name)).toLowerCase().includes(q)
        )
          continue;
        const b = row(i, files);
        b.id = "choice-" + i;
        b.setAttribute("role", "option");
        b.tabIndex = -1;
        list.append(b);
      }
      if (!list.children.length)
        list.textContent =
          files && !q
            ? "Choose PDFs, images or a single media file of one type."
            : "No matching tools.";
      highlight(0);
    }
    input.oninput = filter;
    input.onkeydown = (e) => {
      if (e.isComposing) return;
      if (e.key === "Enter") {
        e.preventDefault();
        list.querySelectorAll("button")[selected]?.click();
      }
      if (["ArrowDown", "ArrowUp"].includes(e.key)) {
        e.preventDefault();
        highlight(selected + (e.key === "ArrowDown" ? 1 : -1));
      }
    };
    filter();
    input.focus();
  }
  function history() {
    show(historyLabel);
    const log = activity().filter((e) => e.format);
    const p = document.createElement("p");
    p.textContent = privateMode()
      ? "Private mode is on."
      : log.length
        ? "Exports from the last seven days. File contents are never saved here."
        : "Your recent exports will appear here.";
    body.append(p);
    for (const e of log) {
      const line = document.createElement("div");
      line.className = "log";
      const label = document.createElement("strong");
      label.textContent = e.tool + " · " + e.format;
      const meta = document.createElement("small");
      meta.textContent =
        new Date(e.time).toLocaleString() +
        " · " +
        Math.ceil((e.size || 0) / 1024) +
        " KB";
      line.append(label, meta);
      body.append(line);
    }
    if (activity().length) {
      const clear = document.createElement("button");
      clear.textContent = "Clear recent tools and exports";
      clear.onclick = () => {
        clearActivity();
        history();
      };
      body.append(clear);
    }
  }
  function customize() {
    show(settings);
    body.innerHTML =
      '<label>Language · ভাষা · भाषा<select id="locale"><option value="en">English</option><option value="bn">বাংলা</option><option value="hi">हिन्दी</option></select></label><p>Applies to navigation, tool names and common controls. Some instructions remain in English.</p>';
    const locale = el("locale") as HTMLSelectElement;
    locale.value = lang;
    locale.onchange = () => {
      localStorage.setItem("orbit.lang", locale.value);
      location.reload();
    };
    function toggle(key: string, label: string, update: () => void) {
      const line = document.createElement("label");
      line.className = "setting";
      const check = document.createElement("input");
      check.type = "checkbox";
      check.checked = localStorage.getItem("orbit." + key) === "1";
      check.onchange = () => {
        localStorage.setItem("orbit." + key, check.checked ? "1" : "0");
        update();
        tap();
      };
      line.append(label, check);
      body.append(line);
    }
    preferences(body, render);
    toggle("diagnostics", "Send anonymous launch and error counts", () => {});
    toggle("preview", "Preview images and PDFs before downloading", () => {});
    toggle("compact", "Compact cards", () =>
      document.body.classList.toggle("compact"),
    );
    toggle("expand", "Show every tool on the dashboard", render);
    toggle("hideRecent", "Hide recent tools", recentBar);
    if (typeof navigator.vibrate === "function")
      toggle("haptic", "Haptic feedback", () => {});
    toggle("private", "Private mode · clear and stop activity history", () => {
      if (privateMode()) {
        clearActivity();
        for (const key of ["script", "promise", "tool"])
          localStorage.removeItem("orbit.errors." + key);
      }
      customize();
    });
    const note = document.createElement("p");
    note.textContent =
      "Alarms and expenses stay on this device. Private mode pauses sync and queued work and stops activity history and diagnostics.";
    body.append(note);
    if (!privateMode()) {
      const stats = document.createElement("small");
      stats.textContent =
        "Local error counts · " +
        ["script", "promise", "tool"]
          .map(
            (key) =>
              key + " " + (localStorage.getItem("orbit.errors." + key) || 0),
          )
          .join(" / ");
      body.append(stats);
    }
  }
  control("jobs", ListOrdered, tr("Queue", "সারি", "कतार"), async () => {
    show("Batch queue");
    const mount = document.createElement("div");
    body.append(mount);
    try {
      const { queuePanel } = await import("./jobs");
      if (mount.isConnected) await queuePanel(mount);
    } catch {
      mount.textContent = "Queue unavailable in this browser.";
    }
  });
  el("guide").onclick = () => {
    show("What’s new");
    tour(body);
  };
  const filePicker = document.createElement("input");
  filePicker.type = "file";
  filePicker.multiple = true;
  filePicker.accept = ".pdf,image/*,audio/*,video/*";
  filePicker.onchange = () => {
    receive(Array.from(filePicker.files || []));
    filePicker.value = "";
  };
  function receive(files: File[]) {
    if (!files.length) return;
    if (files.reduce((n, f) => n + f.size, 0) > 5e7) {
      show("Choose up to 50 MB of files");
      return;
    }
    palette(files);
  }
  function control(id: string, shape: any, label: string, action: () => void) {
    const b = el(id);
    b.innerHTML = svg(shape) + "<span>" + label + "</span>";
    b.ariaLabel = label;
    b.onclick = action;
  }
  control("find", Command, command, () => palette());
  el("find").insertAdjacentHTML("beforeend", "<kbd>Ctrl K</kbd>");
  control("importFiles", Files, tr("Open files", "ফাইল খুলুন", "फ़ाइलें खोलें"), () =>
    filePicker.click(),
  );
  control("history", History, historyLabel, history);
  control("customize", SlidersHorizontal, settings, customize);
  document.body.classList.toggle(
    "compact",
    localStorage.getItem("orbit.compact") === "1",
  );
  const available = () =>
    !document.querySelector("dialog[open]") &&
    !document.body.classList.contains("launching");
  addEventListener("keydown", (e) => {
    if (
      (e.ctrlKey || e.metaKey) &&
      e.key.toLowerCase() === "k" &&
      available()
    ) {
      e.preventDefault();
      palette();
    }
  });
  document.addEventListener("dragover", (e) => {
    if (e.dataTransfer?.types.includes("Files")) {
      e.preventDefault();
      if (available()) el("importFiles").classList.add("dragging");
    }
  });
  document.addEventListener("dragleave", (e) => {
    if (!e.relatedTarget) el("importFiles").classList.remove("dragging");
  });
  document.addEventListener("drop", (e) => {
    if (!e.dataTransfer?.files.length) return;
    e.preventDefault();
    el("importFiles").classList.remove("dragging");
    if (available()) receive(Array.from(e.dataTransfer.files));
  });
  document.addEventListener("paste", (e) => {
    if (available() && e.clipboardData?.files.length) {
      e.preventDefault();
      receive(Array.from(e.clipboardData.files));
    }
  });
  const ticket = new URLSearchParams(location.search).get("shared");
  if (ticket) {
    window.history.replaceState(null, "", "/");
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      show("Share expired. Open the files again.");
    }, 8000);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      channel.port1.close();
      if (e.data?.length) receive(e.data);
      else show("Share expired or over 50 MB. Try again.");
    };
    navigator.serviceWorker?.controller?.postMessage({ ticket }, [
      channel.port2,
    ]);
  }
}
