type Alarm = { due: number; label: string; repeat: boolean };
let alarms: Alarm[] = JSON.parse(localStorage.orbitAlarms || "[]");
let audio: AudioContext | undefined;
function enable() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {}
}
function save() {
  localStorage.orbitAlarms = JSON.stringify(alarms);
}
function alertUser(label: string) {
  const ring = document.getElementById("ring")!;
  const modal =
    document.querySelector<HTMLDialogElement>("dialog[open]") ||
    document.querySelector("dialog")!;
  (modal.open ? modal : document.body).append(ring);
  ring.hidden = false;
  ring.innerHTML =
    "<strong></strong><button>Snooze 5 min</button><button>Dismiss</button>";
  ring.querySelector("strong")!.textContent = label;
  const [snooze, dismiss] = ring.querySelectorAll("button");
  dismiss.onclick = () => {
    ring.hidden = true;
  };
  snooze.onclick = () => {
    alarms.push({ due: Date.now() + 300000, label, repeat: false });
    save();
    ring.hidden = true;
  };
  if (audio) {
    for (let i = 0; i < 6; i++) {
      let osc = audio.createOscillator(),
        vol = audio.createGain(),
        t = audio.currentTime + i * 0.4;
      osc.frequency.value = i % 2 ? 740 : 560;
      vol.gain.value = 0.1;
      vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      osc.connect(vol).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.33);
    }
  }
}
let deadline = Number(localStorage.orbitDeadline || 0),
  remaining = 0;
setInterval(() => {
  const ring = document.getElementById("ring")!;
  if (
    !ring.hidden &&
    ring.closest("dialog") &&
    !document.querySelector("dialog")!.open
  )
    document.body.append(ring);
  const now = Date.now();
  if (deadline && deadline <= now) {
    deadline = remaining = 0;
    delete localStorage.orbitDeadline;
    alertUser("Timer finished");
  }
  let due = alarms.filter((x) => x.due <= now);
  if (due.length) {
    alarms = alarms.filter((x) => x.due > now);
    for (const a of due)
      if (a.repeat) {
        const d = new Date(a.due);
        do {
          d.setDate(d.getDate() + 1);
        } while (d.getTime() <= now);
        alarms.push({ ...a, due: +d });
      }
    save();
    alertUser(due.map((x) => x.label).join(" · "));
  }
}, 300);
let started = 0,
  elapsed = 0,
  laps: string[] = [];
function duration(ms: number, precise = false) {
  const n = Math.floor(ms / 1000);
  return (
    [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":") +
    (precise ? "." + String(Math.floor((ms % 1000) / 10)).padStart(2, "0") : "")
  );
}
export function timeTool(name: string, root: HTMLElement) {
  const notice =
    "<small>Keep Orbit open and the device awake for timely alerts. Browser sound and background limits apply.</small>";
  root.innerHTML =
    '<div class="time"></div><div class="fields"></div><div class="row"></div><div class="queue"></div>';
  const clock = root.querySelector<HTMLElement>(".time")!,
    fields = root.querySelector<HTMLElement>(".fields")!,
    row = root.querySelector(".row")!,
    list = root.querySelector(".queue")!;
  const buttons = (target: Element, label: string, fn: () => void) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    target.append(b);
    return b;
  };
  const remove = (text: string, fn: () => void) => {
    const d = document.createElement("div"),
      s = document.createElement("span");
    s.textContent = text;
    d.append(s);
    buttons(d, "Remove", fn);
    list.append(d);
  };
  let tick = () => {
    clock.textContent = new Date().toLocaleTimeString();
  };
  if (name === "World clock") {
    let zones: string[] = JSON.parse(
      localStorage.orbitZones ||
        '["Asia/Kolkata","Europe/London","America/New_York"]',
    );
    let h12 = localStorage.orbit12 === "true";
    fields.innerHTML =
      "<small></small><label>City or time zone<select></select></label>";
    const face = document.createElement("div");
    face.className = "dial";
    face.setAttribute("aria-hidden", "true");
    face.innerHTML = "<i></i><i></i><i></i>";
    clock.before(face);
    const hands = face.querySelectorAll("i");
    const select = fields.querySelector("select")!;
    for (const z of ["UTC", ...Intl.supportedValuesOf("timeZone")])
      select.add(new Option(z.replaceAll("_", " "), z));
    let refs: HTMLElement[] = [];
    function draw() {
      list.replaceChildren();
      refs = [];
      localStorage.orbitZones = JSON.stringify(zones);
      zones.forEach((z, i) => {
        remove(z, () => {
          zones.splice(i, 1);
          draw();
        });
        refs.push(list.lastElementChild!.querySelector("span")!);
      });
    }
    tick = () => {
      const now = new Date();
      [
        now.getHours() * 30 + now.getMinutes() * 0.5,
        now.getMinutes() * 6 + now.getSeconds() * 0.1,
        now.getSeconds() * 6,
      ].forEach(
        (angle, i) => (hands[i].style.transform = "rotate(" + angle + "deg)"),
      );
      clock.textContent = now.toLocaleTimeString([], { hour12: h12 });
      fields.querySelector("small")!.textContent =
        now.toLocaleDateString([], { dateStyle: "full" }) +
        " · " +
        Intl.DateTimeFormat().resolvedOptions().timeZone;
      refs.forEach(
        (s, i) =>
          (s.textContent =
            zones[i].replaceAll("_", " ") +
            "   " +
            now.toLocaleString([], {
              timeZone: zones[i],
              weekday: "short",
              hour: "2-digit",
              minute: "2-digit",
              hour12: h12,
            })),
      );
    };
    buttons(row, "Add city", () => {
      if (!zones.includes(select.value)) zones.push(select.value);
      draw();
      tick();
    });
    buttons(row, "12 / 24 hour", () => {
      h12 = !h12;
      localStorage.orbit12 = String(h12);
      tick();
    });
    draw();
  } else if (name === "Alarm clock") {
    fields.innerHTML =
      '<label>Local time<input type=time required></label><label>Label<input maxlength=60 placeholder="Alarm"></label><label><input type=checkbox>Repeat daily</label>' +
      notice;
    const [time, label, repeat] = fields.querySelectorAll("input");
    let state = "";
    tick = () => {
      clock.textContent = new Date().toLocaleTimeString();
      if (state === JSON.stringify(alarms)) return;
      state = JSON.stringify(alarms);
      list.replaceChildren();
      alarms.forEach((x, i) =>
        remove(
          x.label +
            " · " +
            new Date(x.due).toLocaleString() +
            (x.repeat ? " · Daily" : ""),
          () => {
            alarms.splice(i, 1);
            save();
            tick();
          },
        ),
      );
    };
    buttons(row, "Set alarm", () => {
      if (!time.reportValidity()) return;
      enable();
      const d = new Date(),
        [h, m] = time.value.split(":").map(Number);
      d.setHours(h, m, 0, 0);
      if (+d <= Date.now()) d.setDate(d.getDate() + 1);
      alarms.push({
        label: label.value.trim() || "Alarm",
        due: +d,
        repeat: repeat.checked,
      });
      save();
      tick();
    });
  } else if (name === "Timer") {
    fields.innerHTML =
      '<div class="strip">' +
      ["Hours", "Minutes", "Seconds"]
        .map(
          (k, i) =>
            "<label>" +
            k +
            "<input type=number required min=0 max=" +
            (i ? 59 : 99) +
            " value=" +
            (i === 1 ? 5 : 0) +
            "></label>",
        )
        .join("") +
      "</div>" +
      notice;
    const inputs = Array.from(fields.querySelectorAll("input"));
    const interval = () =>
      inputs.reduce((n, x) => n * 60 + Number(x.value), 0) * 1000;
    const start = buttons(row, "Start", () => {
      if (!inputs.every((x) => x.reportValidity())) return;
      enable();
      if (deadline) {
        remaining = Math.max(0, deadline - Date.now());
        deadline = 0;
      } else if (remaining || interval())
        deadline = Date.now() + (remaining || interval());
      localStorage.orbitDeadline = String(deadline);
      tick();
    });
    buttons(row, "Reset", () => {
      deadline = remaining = 0;
      delete localStorage.orbitDeadline;
      tick();
    });
    inputs.forEach(
      (x) =>
        (x.oninput = () => {
          remaining = 0;
          tick();
        }),
    );
    tick = () => {
      inputs.forEach((x) => (x.disabled = !!deadline));
      start.textContent = deadline ? "Pause" : remaining ? "Resume" : "Start";
      clock.textContent = duration(
        deadline
          ? Math.max(0, Math.ceil((deadline - Date.now()) / 1000) * 1000)
          : remaining || interval() || 0,
      );
    };
  } else {
    const current = () => elapsed + (started ? Date.now() - started : 0);
    const start = buttons(row, "Start", () => {
      if (started) {
        elapsed = current();
        started = 0;
      } else started = Date.now();
      tick();
    });
    buttons(row, "Lap", () => {
      if (started) laps.unshift(duration(current(), true));
      draw();
    });
    buttons(row, "Reset", () => {
      started = elapsed = 0;
      laps = [];
      draw();
      tick();
    });
    function draw() {
      list.replaceChildren();
      laps.forEach((t, i) => {
        const s = document.createElement("p");
        s.textContent = "Lap " + (laps.length - i) + "   " + t;
        list.append(s);
      });
    }
    draw();
    tick = () => {
      start.textContent = started ? "Pause" : elapsed ? "Resume" : "Start";
      clock.textContent = duration(current(), true);
    };
  }
  row.querySelector("button")!.className = "primary";
  tick();
  const id = setInterval(tick, name === "Stopwatch" ? 30 : 500);
  return () => clearInterval(id);
}
