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
];
const shapes = [LayoutGrid, ShieldCheck, Folder, Briefcase, Globe, Sparkles];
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
}
modal.onclose = () => {
  clean();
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
function render() {
  $("#all").classList.toggle("on", !favorites);
  $("#fav").classList.toggle("on", favorites);
  document
    .querySelectorAll("#categories button")
    .forEach((el, i) =>
      el.setAttribute(
        "aria-pressed",
        String(el.classList.toggle("on", category === i)),
      ),
    );
  const container = $("#cards");
  container.replaceChildren();
  tools.forEach(([name, group, desc, shape, color], id) => {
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
        [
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
        ][id]
      )
        .toLowerCase()
        .includes(search.value.trim().toLowerCase())
    )
      return;
    const card = document.createElement("article");
    card.style.cssText =
      "--c:" + color + ";--delay:" + container.children.length * 35 + "ms";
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
      saved = saved.includes(id)
        ? saved.filter((x) => x !== id)
        : [...saved, id];
      localStorage.setItem("favorites", JSON.stringify(saved));
      if (favorites) render();
      else mark();
    };
    open.onclick = () => {
      show(name, "");
      clean = openTool(id, $("#body"), $("#msg"));
    };
    container.append(card);
  });
  if (!container.children.length)
    container.innerHTML =
      "<p>" +
      (favorites && !saved.length
        ? "Star a tool to save it here."
        : "No matches. Try another category or search.") +
      "</p>";
}
categories.forEach((c, i) => {
  const b = document.createElement("button");
  b.innerHTML = icon(shapes[i], 16) + c;
  b.onclick = () => {
    category = i;
    render();
  };
  $("#categories").append(b);
});
$("#fav").onclick = $("#all").onclick = (e) => {
  favorites = (e.currentTarget as HTMLElement).id === "fav";
  category = 0;
  search.value = "";
  render();
};
search.oninput = render;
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
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
$("#install").onclick = async () => {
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
$("#replay").insertAdjacentHTML("afterbegin", icon(Play, 15));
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
