import { description } from "./descriptions";
import { startSync } from "./cloud";
import { applyAccent, orderIds, arrange, report } from "./preferences";
import { tools, slug } from "./registry";
import { hub } from "./hub";
import { tap, record } from "./activity";
import { groups, lang, title, tr } from "./language";
import { group as sections } from "./catalog";
import { Clock, Calculator, Images, FileStack } from "lucide";
import { timeTool } from "./time";
import { calculate } from "./calculate";
import { workspace } from "./workspace";
import { launch } from "./launch";
import {
  createElement,
  Layers,
  Star,
  Moon,
  Sun,
  Download,
  Search,
  LayoutGrid,
  ShieldCheck,
  Folder,
  Briefcase,
  Globe,
  Sparkles,
  Play,
  ArrowUpRight,
  X,
} from "lucide";
import { openTool } from "./tools";
const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
function icon(shape: any, size = 18) {
  return createElement(shape, {
    width: size,
    height: size,
    "stroke-width": 1.9,
  }).outerHTML;
}
const categories = [
  "All",
  "Security",
  "Files",
  "Productivity",
  "Web",
  "Smart tools",
  "PDF",
  "Images",
  "Calculators",
  "Clock",
  "Media",
];
const shapes = [
  LayoutGrid,
  ShieldCheck,
  Folder,
  Briefcase,
  Globe,
  Sparkles,
  FileStack,
  Images,
  Calculator,
  Clock,
  Play,
];
const order = [0, 6, 7, 8, 9, 10, 2, 3, 1, 4, 5];
document.documentElement.lang = lang;
if (lang === "bn" || lang === "hi")
  import("./strings").then((m) => m.localize());
groups.forEach((name, i) => {
  if (name) categories[i] = name;
});
$("h1").innerHTML =
  tr("Your toolbox", "আপনার টুলবক্স", "आपका टूलबॉक्स") + "<span>.</span>";
$(".intro p").textContent =
  tools.length +
  tr(" tools in one workspace.", "টি টুল এক জায়গায়।", " टूल एक जगह।");
$("#all").textContent = tr("All tools", "সব টুল", "सभी टूल");
$("#fav").textContent = tr("Favorites", "পছন্দ", "पसंदीदा");
$("#install").textContent = tr("Install app", "ইনস্টল", "इंस्टॉल");

let sub = "All";
let category = 0,
  favorites = false,
  saved: number[] = JSON.parse(localStorage.getItem("favorites") || "[]");
const search = $("#search input") as HTMLInputElement;
search.placeholder = tr("Search tools...", "টুল খুঁজুন...", "टूल खोजें...");
search.ariaLabel = search.placeholder;
$("#search").insertAdjacentHTML("afterbegin", icon(Search, 20));
$("#all").insertAdjacentHTML("afterbegin", icon(Layers));
$("#fav").insertAdjacentHTML("afterbegin", icon(Star));
$("#install").insertAdjacentHTML("afterbegin", icon(Download));
const modal = document.querySelector<HTMLDialogElement>("#tool")!;
let clean = () => {};
function show(title: string, content: string) {
  promo.hidden = true;
  $("#head").innerHTML =
    "<h2>" +
    title +
    '</h2><button aria-label="Close">' +
    icon(X, 23) +
    "</button>";
  $("#head button").onclick = () => modal.close();
  $("#body").innerHTML = content;
  $("#msg").textContent = "";
  modal.showModal();
  modal.scrollTop = 0;
}
modal.onclose = () => {
  if (modal.open) return;
  clean();
  modal.classList.remove("wide");
  clean = () => {};
  $("#body").replaceChildren();
};
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
};
function openById(id: number, files?: File[]) {
  if (id < 0) return;
  if (modal.open || $("#body").childElementCount) {
    clean();
    clean = () => {};
  }
  const [name, group] = tools[id];
  record(name);
  tap();

  show(title(id, name), "");
  const root = $("#body"),
    msg = $("#msg");
  modal.scrollTop = 0;
  modal.classList.toggle("wide", group === 6 || group === 7 || group === 10);
  clean =
    group === 9
      ? timeTool(name, root)
      : group === 8
        ? calculate(name, root)
        : group === 6 || group === 7 || group === 10
          ? workspace(name, root, msg, group, files, (next, file) =>
              openById(
                tools.findIndex((t) => t[0] === next),
                [file],
              ),
            )
          : openTool(id, root, msg);
}

let pendingSearch = 0;
const sorted = tools.map((tool, id) => ({ tool, id }));
function render() {
  clearTimeout(pendingSearch);
  const query = search.value.trim().toLowerCase();
  $("#all").classList.toggle("on", !favorites);
  $("#fav").classList.toggle("on", favorites);
  document
    .querySelectorAll("#categories button")
    .forEach((el, i) =>
      el.setAttribute(
        "aria-pressed",
        String(el.classList.toggle("on", category === order[i])),
      ),
    );
  const bar = $("#groups");
  bar.replaceChildren();
  if (category === 6 || category === 7) {
    const names = new Set(
      tools.filter((t) => t[1] === category).map((t) => sections[t[0]]),
    );
    for (const label of ["All", ...names]) {
      const b = document.createElement("button");
      b.textContent = label;
      b.classList.toggle("on", sub === label);
      b.onclick = () => {
        sub = label;
        render();
      };
      bar.append(b);
    }
  }
  const container = $("#cards");
  container.classList.toggle(
    "overview",
    !category && !favorites && !search.value.trim(),
  );
  let inGroup = 0;
  container.replaceChildren();

  let lastGroup = -1;
  const ids = orderIds();
  sorted.sort(
    (a, b) =>
      order.indexOf(a.tool[1]) - order.indexOf(b.tool[1]) ||
      ids.indexOf(a.id) - ids.indexOf(b.id),
  );
  sorted.forEach(({ tool: [name, group, desc, shape, color], id }) => {
    if (sub !== "All" && sections[name] !== sub) return;
    if (
      (favorites && !saved.includes(id)) ||
      (category && category !== group) ||
      !(
        title(id, name) +
        " " +
        name +
        " " +
        description(id, desc) +
        " " +
        desc +
        " " +
        categories[group] +
        " " +
        ([
          "password",
          "zip",
          "money",
          "temperature",
          "video",
          "merge",
          "uptime",
          "resume",
          "camera",
          "chat",
        ][id] ||
          sections[name] ||
          "")
      )
        .toLowerCase()
        .includes(query)
    )
      return;
    if (
      !category &&
      !favorites &&
      !search.value.trim() &&
      lastGroup !== group
    ) {
      const heading = document.createElement("h2");
      heading.className = "sectionTitle";
      heading.textContent = categories[group];
      const total = tools.filter((t) => t[1] === group).length;
      const count = document.createElement("small");
      count.textContent = String(total);
      heading.append(count);
      if (total > 3 && localStorage.getItem("orbit.expand") !== "1") {
        const view = document.createElement("button");
        view.textContent =
          tr("View all ", "সব দেখুন ", "सभी देखें ") + total + " ↗";
        view.onclick = () => {
          category = group;
          render();
          $("#categories").scrollIntoView({ block: "start" });
          $("#categories .on").scrollIntoView({
            block: "nearest",
            inline: "center",
          });
        };
        heading.append(view);
      }
      container.append(heading);
      lastGroup = group;
      inGroup = 0;
    }
    const card = document.createElement("article");
    card.draggable = true;
    card.ondragstart = (e) => {
      e.dataTransfer?.setData("application/x-orbit-tool", String(id));
      card.classList.add("moving");
    };
    card.ondragend = () => card.classList.remove("moving");
    card.ondragover = (e) => {
      if (e.dataTransfer?.types.includes("application/x-orbit-tool")) {
        e.preventDefault();
        card.classList.add("over");
      }
    };
    card.ondragleave = () => card.classList.remove("over");
    card.ondrop = (e) => {
      card.classList.remove("over");
      const data = e.dataTransfer?.getData("application/x-orbit-tool");
      if (!data) return;
      e.preventDefault();
      const from = Number(data);
      if (tools[from]?.[1] === group) {
        arrange(from, id);
        render();
      }
    };
    inGroup++;
    if (
      localStorage.getItem("orbit.expand") !== "1" &&
      inGroup > 3 &&
      container.classList.contains("overview")
    )
      card.hidden = true;
    card.style.cssText =
      "--c:" +
      color +
      ";--delay:" +
      Math.min(container.children.length, 6) * 28 +
      "ms";
    card.innerHTML =
      '<button class="open"><span class="tile">' +
      icon(shape, 28) +
      "</span><strong>" +
      title(id, name) +
      '</strong><span class="desc">' +
      description(id, desc) +
      '</span><span class="bottom"><span class="tag">' +
      categories[group] +
      "</span>" +
      icon(ArrowUpRight, 21) +
      '</span></button><button class="star" aria-label="Favorite ' +
      name +
      '">' +
      icon(Star, 20) +
      "</button>";
    const [open, star] = card.querySelectorAll("button");
    function mark() {
      star.classList.toggle("saved", saved.includes(id));
      star.setAttribute("aria-pressed", String(saved.includes(id)));
    }
    mark();
    star.onclick = () => {
      tap();
      const previous = saved;
      saved = saved.includes(id)
        ? saved.filter((x) => x !== id)
        : [...saved, id];
      mark();
      try {
        localStorage.setItem("favorites", JSON.stringify(saved));
      } catch {
        saved = previous;
        mark();
        $("#network").textContent =
          "Unable to save favorites. Check browser storage.";
        return;
      }
      if (favorites) render();
    };
    open.onclick = () => openById(id);
    if (
      group === 4 ||
      ["Social downloads", "Direct media download"].includes(name)
    )
      card
        .querySelector(".tag")!
        .append(tr(" · Online", " · অনলাইন", " · ऑनलाइन"));
    else if (
      [
        "Convert to MP3",
        "Convert to MP4",
        "Blur face",
        "Remove background",
        "Translate PDF",
        "Word to PDF",
        "PowerPoint to PDF",
        "Excel to PDF",
      ].includes(name)
    )
      card
        .querySelector(".tag")!
        .append(
          tr(
            " · May need internet",
            " · ইন্টারনেট লাগতে পারে",
            " · इंटरनेट लग सकता है",
          ),
        );
    container.append(card);
  });
  if (!container.children.length) {
    const empty = favorites && !saved.length;
    container.innerHTML =
      '<div class="empty"><div role="status">' +
      icon(empty ? Star : Search, 28) +
      (empty
        ? "<h2>No favorites yet</h2><p>Star a tool to keep it here.</p>"
        : "<h2>No tools found</h2><p>Try a shorter search or browse all categories.</p>") +
      "</div><button>Browse all tools</button></div>";
    container.querySelector("button")!.onclick = () => {
      $("#all").click();
      search.focus();
    };
  }
}
order.forEach((i) => {
  const c = categories[i];
  const b = document.createElement("button");
  b.innerHTML = icon(shapes[i], 16) + c;
  b.onclick = () => {
    category = i;
    sub = "All";
    search.value = "";
    b.scrollIntoView({ block: "nearest", inline: "center" });
    render();
  };
  $("#categories").append(b);
});
$("#fav").onclick = $("#all").onclick = (e) => {
  favorites = (e.currentTarget as HTMLElement).id === "fav";
  category = 0;
  sub = "All";
  search.value = "";
  $("#categories").scrollLeft = 0;
  render();
};
search.oninput = () => {
  if (search.value) {
    category = 0;
    sub = "All";
    $("#categories").scrollLeft = 0;
  }
  if (search.value) pendingSearch = window.setTimeout(render, 150);
  else render();
};
onkeydown = (e) => {
  if (
    e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    /^Digit[1-9]$/.test(e.code) &&
    !document.querySelector("dialog[open]") &&
    !document.body.classList.contains("launching")
  ) {
    const key = localStorage.getItem("orbit.key." + e.code.slice(-1));
    if (key !== null && tools[Number(key)]) {
      e.preventDefault();
      openById(Number(key));
      return;
    }
  }
  if (
    e.key === "/" &&
    !document.querySelector("dialog[open]") &&
    document.activeElement !== search
  ) {
    e.preventDefault();
    search.focus();
  }
};
function theme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  $("#theme").innerHTML = icon(dark ? Sun : Moon);
}
theme(localStorage.theme === "dark");
$("#theme").onclick = () => {
  localStorage.theme = localStorage.theme === "dark" ? "light" : "dark";
  theme(localStorage.theme === "dark");
};
let install: any;
const installed = matchMedia(
  "(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui), (display-mode: window-controls-overlay)",
);
let added = false;
const promo = document.createElement("aside");
promo.id = "promo";
promo.hidden = true;
promo.innerHTML =
  '<img loading="lazy" decoding="async" width="42" height="42" src="nav.webp" alt=""><div><strong>Take Orbit on the go</strong><p>Install Orbit for one-tap access and offline tools.</p><div class="row"><button class="primary">Install app</button><button>Not now</button></div></div>';
document.body.append(promo);
const [accept, later] = promo.querySelectorAll("button");
function dismiss() {
  promo.hidden = true;
  localStorage.orbitLater = String(Date.now() + 7 * 86400000);
}
function syncInstall() {
  const app =
    added ||
    installed.matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true ||
    document.referrer.startsWith("android-app://");
  $("#install").hidden = app;
  if (app) promo.hidden = true;
}
syncInstall();
installed.addEventListener("change", syncInstall);
addEventListener("appinstalled", () => {
  added = true;
  dismiss();
  syncInstall();
});
later.onclick = dismiss;
accept.onclick = () => {
  dismiss();
  $("#install").click();
};
setTimeout(() => {
  if (
    !$("#install").hidden &&
    !document.querySelector("dialog[open]") &&
    Date.now() > Number(localStorage.orbitLater || 0) &&
    document.visibilityState === "visible"
  )
    promo.hidden = false;
}, 3800);

addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
$("#install").onclick = async () => {
  dismiss();
  if (install) {
    await install.prompt();
    install = null;
  } else
    show(
      "Install Orbit",
      "<p>On Android or desktop, open the Chrome or Edge menu and choose Install Orbit or Add to Home screen.</p><p>On iPhone or iPad, open Safari, tap Share, then Add to Home Screen.</p><p>If installation is unavailable, open Orbit in a regular browser tab and reload once.</p>",
    );
};
function status() {
  $("#network").textContent = navigator.onLine
    ? tr("● Online", "● অনলাইন", "● ऑनलाइन")
    : tr("○ Offline", "○ অফলাইন", "○ ऑफलाइन");
}
ononline = onoffline = status;
status();
applyAccent();
report("launch");
hub(tools, openById, render);
function refreshPreferences() {
  saved = JSON.parse(localStorage.getItem("favorites") || "[]");
  applyAccent();
  theme(localStorage.theme === "dark");
  document.body.classList.toggle(
    "compact",
    localStorage.getItem("orbit.compact") === "1",
  );
  render();
  dispatchEvent(new Event("orbit-activity"));
  if ((localStorage.getItem("orbit.lang") || "en") !== lang) {
    banner(
      tr(
        "Language changed. Reload when ready.",
        "ভাষা বদলেছে। কাজ শেষে রিলোড করুন।",
        "भाषा बदल गई। काम पूरा करके रीलोड करें।",
      ),
      tr("Reload", "রিলোড", "रीलोड"),
      () => location.reload(),
    );
  }
}
addEventListener("orbit-synced", refreshPreferences);
addEventListener("storage", (e) => {
  if (e.key === "orbit.link.v1") refreshPreferences();
});
setTimeout(startSync, 250);
render();
launch();
const noteBar = $("#notice");
function banner(text: string, action: string, fn: () => void) {
  noteBar.hidden = false;
  noteBar.replaceChildren(text);
  const b = document.createElement("button");
  b.textContent = action;
  b.onclick = () => {
    noteBar.hidden = true;
    fn();
  };
  const x = document.createElement("button");
  x.textContent = "×";
  x.ariaLabel = "Dismiss";
  x.onclick = () => {
    noteBar.hidden = true;
  };
  noteBar.append(b, x);
}
const target = new URLSearchParams(location.search).get("tool");
const route = tools.findIndex(([name]) => slug(name) === target);
if (route >= 0) {
  history.replaceState(null, "", "/");
  if (document.body.classList.contains("launching"))
    setTimeout(() => {
      if (!document.querySelector("dialog[open]")) openById(route);
    }, 2350);
  else openById(route);
} else if (
  !localStorage.getItem("orbit.v41") &&
  !location.search &&
  !location.hash
) {
  localStorage.setItem("orbit.v41", "1");
  banner(
    tr(
      "Orbit 4.1 · Sync settings across devices.",
      "Orbit 4.1 · ডিভাইসের মধ্যে সেটিংস সিঙ্ক করুন।",
      "Orbit 4.1 · डिवाइसों पर सेटिंग्स सिंक करें।",
    ),
    tr("Quick tour", "দেখুন", "देखें"),
    () => $("#guide").click(),
  );
}
if ("indexedDB" in window && localStorage.getItem("orbit.private") !== "1")
  setTimeout(
    () => import("./jobs").then((m) => m.runQueue()).catch(() => {}),
    2700,
  );
function invitation() {
  const found = location.hash.match(/^#(sign|scan)-[a-f0-9-]{36}$/);
  if (!found || modal.open) return;
  const label = found[1] === "sign" ? "Sign PDF" : "Scan to PDF";
  search.value = label;
  category = 0;
  sub = "All";
  favorites = false;
  render();
  document.querySelector<HTMLButtonElement>("article .open")?.click();
}
invitation();
window.addEventListener("hashchange", invitation);
if ("serviceWorker" in navigator && navigator.serviceWorker.controller)
  navigator.serviceWorker.addEventListener("controllerchange", () =>
    banner(
      "Orbit has been updated. Finish your work before reloading.",
      "Reload",
      () => location.reload(),
    ),
  );
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => ($("#network").textContent = "Offline mode unavailable"));
const canvas = document.querySelector("canvas")!,
  ctx = canvas.getContext("2d")!;
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let last = -100,
  visible = true;
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
function draw(ms: number) {
  if (!reduce.matches) requestAnimationFrame(draw);
  if (
    !visible ||
    ms - last < 40 ||
    (ms < 1600 &&
      !reduce.matches &&
      document.body.classList.contains("launching"))
  )
    return;
  last = ms;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  if (
    canvas.width !== Math.round(w * scale) ||
    canvas.height !== Math.round(h * scale)
  ) {
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
  }
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const t = ms * 0.00052;
  ctx.strokeStyle = "#141411";
  ctx.lineWidth = 2.25;
  const radius = Math.min(w * 0.145, h * 0.68);
  for (let i = 0; i < 18; i++) {
    const v = i / 17;
    ctx.beginPath();
    ctx.ellipse(
      w * (0.65 + v * 0.27),
      h * (0.56 - 0.12 * v),
      radius,
      radius * (0.41 + 0.1 * Math.sin(t + 3 * v)),
      -0.86 + 0.16 * Math.cos(t + v * 4),
      0,
      2 * Math.PI,
    );
    ctx.stroke();
  }
}
new ResizeObserver(() => {
  if (reduce.matches) {
    last = -100;
    draw(0);
  }
}).observe(canvas);
reduce.onchange = () => requestAnimationFrame(draw);
requestAnimationFrame(draw);
