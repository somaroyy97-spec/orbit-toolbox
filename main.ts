import { extra, group as sections } from "./catalog";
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
  KeyRound,
  FolderOpen,
  Wallet,
  CloudSun,
  Play,
  FileText,
  Activity,
  ClipboardCheck,
  Hand,
  MessagesSquare,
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
const tools: [string, number, string, any, string][] = [
  [
    "PassForge",
    1,
    "Generate strong passwords with custom rules.",
    KeyRound,
    "#7345ed",
  ],
  [
    "File Organizer",
    2,
    "Sort files by type and spot duplicate copies.",
    FolderOpen,
    "#2285f2",
  ],
  [
    "Expense Tracker",
    3,
    "Log expenses and track your spending in ₹.",
    Wallet,
    "#0aa881",
  ],
  [
    "Weather",
    4,
    "Check local conditions and a five-day forecast.",
    CloudSun,
    "#f18a13",
  ],
  [
    "YouTube Insights",
    4,
    "Find video details, channel and thumbnail.",
    Play,
    "#ee394e",
  ],
  [
    "PDF Toolkit",
    2,
    "Merge PDFs or extract the pages you need.",
    FileText,
    "#db4a9c",
  ],
  [
    "Site Monitor",
    4,
    "Check a website’s reachability over time.",
    Activity,
    "#128dae",
  ],
  [
    "Résumé Match",
    5,
    "Compare résumé keywords with a job listing.",
    ClipboardCheck,
    "#5765ee",
  ],
  [
    "Gesture Control",
    5,
    "Move your hand to change slides on camera.",
    Hand,
    "#e86935",
  ],
  [
    "Document Q&A",
    5,
    "Find relevant passages in a PDF or text file.",
    MessagesSquare,
    "#9646e6",
  ],
];
tools.push(...extra);
const order = [0, 6, 7, 8, 9, 10, 2, 3, 1, 4, 5];
$("#count").textContent = String(tools.length);
let sub = "All";
let category = 0,
  favorites = false,
  saved: number[] = JSON.parse(localStorage.getItem("favorites") || "[]");
const search = $("#search input") as HTMLInputElement;
$("#search").insertAdjacentHTML("afterbegin", icon(Search, 20));
$("#all").insertAdjacentHTML("afterbegin", icon(Layers));
$("#fav").insertAdjacentHTML("afterbegin", icon(Star));
$("#install").insertAdjacentHTML("afterbegin", icon(Download));
const modal = document.querySelector("dialog")!;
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
let pendingSearch = 0;
const sorted = tools
  .map((tool, id) => ({ tool, id }))
  .sort((a, b) => order.indexOf(a.tool[1]) - order.indexOf(b.tool[1]));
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
  sorted.forEach(({ tool: [name, group, desc, shape, color], id }) => {
    if (sub !== "All" && sections[name] !== sub) return;
    if (
      (favorites && !saved.includes(id)) ||
      (category && category !== group) ||
      !(
        name +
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
      if (total > 3) {
        const view = document.createElement("button");
        view.textContent = "View all " + total + " ↗";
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
    inGroup++;
    if (inGroup > 3 && container.classList.contains("overview"))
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
      name +
      '</strong><span class="desc">' +
      desc +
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
    open.onclick = () => {
      show(name, "");
      const root = $("#body"),
        msg = $("#msg");
      modal.scrollTop = 0;
      modal.classList.toggle(
        "wide",
        group === 6 || group === 7 || group === 10,
      );
      clean =
        group === 9
          ? timeTool(name, root)
          : group === 8
            ? calculate(name, root)
            : group === 6 || group === 7 || group === 10
              ? workspace(name, root, msg, group)
              : openTool(id, root, msg);
    };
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
  if (e.key === "/" && !modal.open && document.activeElement !== search) {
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
  '<img loading="lazy" decoding="async" width="42" height="42" src="orbit-192.png" alt=""><div><strong>Take Orbit on the go</strong><p>Install Orbit for one-tap access and offline tools.</p><div class="row"><button class="primary">Install app</button><button>Not now</button></div></div>';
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
    !modal.open &&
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
  $("#network").textContent = navigator.onLine ? "● Online" : "○ Offline";
}
ononline = onoffline = status;
status();
render();
launch();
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
  if (!visible || ms - last < 40) return;
  last = ms;
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (canvas.width !== w * 2 || canvas.height !== h * 2) {
    canvas.width = w * 2;
    canvas.height = h * 2;
  }
  ctx.setTransform(2, 0, 0, 2, 0, 0);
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
