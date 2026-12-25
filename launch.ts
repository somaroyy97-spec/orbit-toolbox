export function launch() {
  const splash = document.getElementById("launch")!;
  const replay = document.getElementById("replay")!;
  const skip = document.getElementById("skip")!;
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
  skip.onclick = finish;
  replay.onclick = play;
  function preference() {
    replay.hidden = reduced.matches;
    if (reduced.matches) finish();
  }
  reduced.addEventListener("change", preference);
  window.addEventListener("keydown", (e) => {
    if (
      !splash.hidden &&
      (e.key === "Escape" || e.key === "Enter" || e.key === " ")
    ) {
      e.preventDefault();
      finish();
    }
  });
  preference();
  play();
}
