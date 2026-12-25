export function launch() {
  const splash = document.getElementById("launch")!;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const rest = document.querySelectorAll<HTMLElement>("header,main");
  let timeout = 0;
  function finish() {
    clearTimeout(timeout);
    splash.hidden = true;
    splash.classList.remove("playing");
    rest.forEach((n) => (n.inert = false));
    document.body.classList.remove("launching");
  }
  function play() {
    if (reduced.matches) {
      finish();
      return;
    }
    splash.hidden = false;
    document.body.classList.add("launching");
    rest.forEach((n) => (n.inert = true));
    splash.classList.add("playing");
    timeout = window.setTimeout(finish, 2320);
  }
  const installed =
    matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone;
  if (!installed || reduced.matches) return;
  try {
    if (localStorage.getItem("orbit.intro.seen")) return;
    localStorage.setItem("orbit.intro.seen", "1");
    play();
  } catch {
    finish();
  }
}
