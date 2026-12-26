import { record } from "./activity";
import { zipSync } from "fflate";

const words = (s: string) => [
  ...new Set(
    s
      .toLowerCase()
      .match(/[\p{L}\d][\p{L}\d+#-]*/gu)
      ?.filter(
        (x) =>
          x.length > 1 &&
          !"the is of and to in it with on or an for that this from are as you at be what does how where why when who can have will about"
            .split(" ")
            .includes(x),
      ),
  ),
];
function download(data: Uint8Array, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([new Uint8Array(data)]));
  a.download = name;
  a.click();
  record(
    name.endsWith(".zip") ? "File Organizer" : "PDF Toolkit",
    name,
    data.length,
  );
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function random(n: number) {
  let r;
  do {
    r = crypto.getRandomValues(new Uint8Array(1))[0];
  } while (r >= 256 - (256 % n));
  return r % n;
}
export function openTool(id: number, root: HTMLElement, msg: HTMLElement) {
  const abort = new AbortController();
  let stop = () => {};
  const el = (s: string) => root.querySelector<HTMLInputElement>("#" + s)!;
  const val = (s: string) => el(s).value.trim();
  const note = (s: string) => {
    if (!abort.signal.aborted) msg.textContent = s;
  };
  const out = (s: string) => {
    if (!abort.signal.aborted) el("out").textContent = s;
  };
  function setup(html: string, action: string, run: () => any) {
    root.innerHTML =
      html +
      '<button id="go" class="primary">' +
      action +
      '</button><div id="out"></div>';
    const b = el("go");
    b.onclick = async () => {
      b.disabled = true;
      note("");
      try {
        await run();
      } catch (e) {
        note(e instanceof Error ? e.message : "Try again.");
      } finally {
        b.disabled = false;
      }
    };
  }
  const input = (title: string, key: string, attrs = "") =>
    "<label>" + title + '<input id="' + key + '" ' + attrs + "></label>";
  const area = (title: string, key: string) =>
    "<label>" + title + '<textarea id="' + key + '"></textarea></label>';
  const files = () => {
    const list = Array.from(el("files").files || []);
    if (!list.length || list.reduce((n, f) => n + f.size, 0) > 50e6)
      throw Error("Choose files totaling up to 50 MB.");
    return list;
  };
  const read = async () => {
    const file = el("files").files?.[0];
    if (!file) return val("text");
    files();
    if (!file.name.toLowerCase().endsWith(".pdf")) return await file.text();
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = "./worker.mjs";
    const task = pdf.getDocument({ data: await file.arrayBuffer() });
    const doc = await task.promise;
    let result = "";
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        if (abort.signal.aborted) break;
        const page = await doc.getPage(i);
        result +=
          (await page.getTextContent()).items
            .map((x) => ("str" in x ? x.str : ""))
            .join(" ") + "\n";
      }
    } finally {
      await task.destroy();
    }
    if (!result.trim())
      throw Error("No selectable text. Try a text PDF or paste the text.");
    return result;
  };
  const online = "<p>Internet required. </p>";
  const get = async (url: string) => {
    const r = await fetch(url, {
      signal: AbortSignal.any([abort.signal, AbortSignal.timeout(12000)]),
      credentials: "omit",
    });
    if (!r.ok) throw Error("Service unavailable or no result.");
    return r.json();
  };
  if (id === 0) {
    const sets = [
      "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
      "abcdefghijklmnopqrstuvwxyz",
      "0123456789",
      "!@#$%^&*+-_=?.",
    ];
    let history: string[] = [];
    setup(
      '<output id="pw"></output><div class="line"><span id="rating"></span><button id="copy">Copy</button></div>' +
        input("Length", "len", "type=number min=12 max=64 value=20") +
        '<div class="line">' +
        ["A–Z", "a–z", "0–9", "!@#"]
          .map(
            (s, i) =>
              '<label><input checked type=checkbox id="c' +
              i +
              '">' +
              s +
              "</label>",
          )
          .join("") +
        '</div><label><input type=checkbox id="keep">Show last five until closed</label>',
      "Generate password",
      () => {
        const pools = sets.filter((_, i) => el("c" + i).checked),
          pool = pools.join(""),
          n = Number(val("len"));
        if (!pools.length || !Number.isInteger(n) || n < 12 || n > 64)
          throw Error("Select a character type and enter 12–64.");
        let p = "";
        do {
          p = Array.from({ length: n }, () => pool[random(pool.length)]).join(
            "",
          );
        } while (!pools.every((set) => [...p].some((c) => set.includes(c))));
        el("pw").textContent = p;
        el("rating").textContent =
          "Estimated strength · " +
          (n * Math.log2(pool.length) < 60
            ? "Weak"
            : n * Math.log2(pool.length) < 90
              ? "Moderate"
              : "Strong");
        if (el("keep").checked) {
          history = [p, ...history].slice(0, 5);
          out(history.join("\n"));
        }
      },
    );
    el("keep").onchange = () => {
      history = [];
      out("");
    };
    el("copy").onclick = async () => {
      try {
        await navigator.clipboard.writeText(el("pw").textContent!);
        note("Copied");
      } catch {
        note("Select the password to copy manually.");
      }
    };
    el("go").click();
  }
  if (id === 1) {
    setup(
      "<p>Download sorted copies in a ZIP. Originals stay untouched. Duplicate files are flagged and kept.</p>" +
        input("Choose files · 50 MB total", "files", "type=file multiple"),
      "Organize & download",
      async () => {
        const archive: Record<string, Uint8Array> = {},
          hashes = new Map(),
          report = [];
        for (const file of files()) {
          const bytes = new Uint8Array(await file.arrayBuffer()),
            hash = String(
              new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
            );
          const name = file.name.replace(/[\\/]/g, "_"),
            ext = name.split(".").pop()!.toLowerCase();
          const folder = hashes.has(hash)
            ? "Duplicates"
            : /^(png|jpg|jpeg|gif|webp|svg)$/.test(ext)
              ? "Images"
              : /^(pdf|txt|docx?|xlsx?|csv|pptx?)$/.test(ext)
                ? "Documents"
                : /^(mp[34]|mov|wav|mkv)$/.test(ext)
                  ? "Media"
                  : /^(py|js|ts|css|html|java|c)$/.test(ext)
                    ? "Code"
                    : "Other";
          let path = folder + "/" + name,
            i = 1;
          while (archive[path]) path = folder + "/" + i++ + "-" + name;
          archive[path] = bytes;
          report.push(
            path + (hashes.has(hash) ? " = " + hashes.get(hash) : ""),
          );
          if (!hashes.has(hash)) hashes.set(hash, path);
        }
        out(report.join("\n"));
        download(zipSync(archive, { level: 0 }), "Orbit-files.zip");
      },
    );
  }
  if (id === 2) {
    let rows: { name: string; cost: number; date: string }[] = JSON.parse(
      localStorage.expenses || "[]",
    );
    function list() {
      const total = rows.reduce((a, b) => a + b.cost, 0);
      out("Total spent   ₹" + (total / 100).toFixed(2));
      rows.forEach((r, i) => {
        const line = document.createElement("div");
        line.className = "line";
        line.textContent =
          r.date + " · " + r.name + "  ₹" + (r.cost / 100).toFixed(2);
        const b = document.createElement("button");
        b.textContent = "Remove";
        b.onclick = () => {
          rows.splice(i, 1);
          save();
        };
        line.append(b);
        el("out").append(line);
      });
    }
    function save() {
      const before = localStorage.expenses || "[]";
      try {
        localStorage.setItem("expenses.previous", before);
        localStorage.expenses = JSON.stringify(rows);
      } catch {
        rows = JSON.parse(before);
        note("Storage full. Changes were not saved.");
      }
      list();
    }
    setup(
      '<p>Saved only in this browser. <button id="undo">Restore previous list</button></p>' +
        input("Expense", "name", "maxlength=50") +
        input("Amount in ₹", "cost", "type=number min=0.01 step=0.01"),
      "Add expense",
      () => {
        const cost = Math.round(Number(val("cost")) * 100);
        if (
          !val("name") ||
          !el("cost").checkValidity() ||
          !Number.isSafeInteger(cost) ||
          cost < 1
        )
          throw Error("Enter a name and positive amount.");
        rows.unshift({
          name: val("name"),
          cost,
          date: new Date().toLocaleDateString("en-IN"),
        });
        save();
        el("cost").value = el("name").value = "";
      },
    );
    el("undo").onclick = () => {
      const prior = localStorage.getItem("expenses.previous");
      if (!prior) return note("No saved changes to restore.");
      rows = JSON.parse(prior);
      save();
    };
    list();
  }
  if (id === 3)
    setup(
      online +
        input("City", "city", 'placeholder="Kolkata"') +
        '<a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather by Open-Meteo ↗</a>',
      "Get forecast",
      async () => {
        out("");
        if (!val("city")) throw Error("Enter a city.");
        const city = val("city");
        async function loadPage(page: number) {
          const res = await fetch("/api/weather", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "omit",
            signal: AbortSignal.any([abort.signal, AbortSignal.timeout(12500)]),
            body: JSON.stringify({ city, page }),
          });
          if (abort.signal.aborted) return;
          if (!res.headers.get("content-type")?.includes("application/json")) {
            if (
              page !== 1 ||
              !["localhost", "127.0.0.1"].includes(location.hostname)
            )
              throw Error("Forecast service unavailable.");
            const place = (
              await get(
                "https://geocoding-api.open-meteo.com/v1/search?count=1&name=" +
                  encodeURIComponent(city),
              )
            ).results?.[0];
            if (!place) throw Error("No city found.");
            const data = await get(
              "https://api.open-meteo.com/v1/forecast?latitude=" +
                place.latitude +
                "&longitude=" +
                place.longitude +
                "&current=temperature_2m,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=5&timezone=auto",
            );
            display({ ...data, place, pages: 1 }, page);
            return;
          }
          const data = await res.json();
          if (!res.ok)
            throw Error(data.error || "Forecast service unavailable.");
          display(data, page);
        }
        function display(
          { place, current: c, daily: d, pages }: any,
          page: number,
        ) {
          if (abort.signal.aborted) return;
          out(
            place.name +
              ", " +
              place.country +
              " · " +
              c.temperature_2m +
              "°C\nHumidity " +
              c.relative_humidity_2m +
              "% · Wind " +
              c.wind_speed_10m +
              " km/h\n\n" +
              d.time
                .map(
                  (day: string, i: number) =>
                    day +
                    "   " +
                    d.temperature_2m_min[i] +
                    "° – " +
                    d.temperature_2m_max[i] +
                    "°   Rain " +
                    d.precipitation_probability_max[i] +
                    "%",
                )
                .join("\n"),
          );
          if (pages < 2) return;
          const nav = document.createElement("div");
          nav.className = "forecast-nav";
          nav.innerHTML =
            "<button>Previous</button><span></span><button>Next</button>";
          nav.querySelector("span")!.textContent = page + " / " + pages;
          nav.querySelectorAll("button").forEach((button, i) => {
            const next = page + (i ? 1 : -1);
            button.disabled = next < 1 || next > pages;
            button.onclick = async () => {
              if (el("go").disabled) return;
              el("go").disabled = true;
              button.disabled = true;
              note("Loading forecast…");
              try {
                await loadPage(next);
                note("");
              } catch (e) {
                note(e instanceof Error ? e.message : "Try again.");
              } finally {
                button.disabled = false;
                if (!abort.signal.aborted) el("go").disabled = false;
              }
            };
          });
          el("out").append(nav);
        }
        await loadPage(1);
      },
    );
  if (id === 4)
    setup(
      online + input("YouTube video URL", "url", "type=url"),
      "Look up video",
      async () => {
        out("");
        const u = new URL(val("url")),
          code =
            u.hostname === "youtu.be"
              ? u.pathname.slice(1)
              : /(^|\.)youtube\.com$/.test(u.hostname)
                ? u.searchParams.get("v") || u.pathname.split("/")[2]
                : "";
        if (!/^[\w-]{11}$/.test(code || ""))
          throw Error("Enter a valid YouTube link.");
        const data = await get(
          "https://www.youtube.com/oembed?format=json&url=" +
            encodeURIComponent("https://www.youtube.com/watch?v=" + code),
        );
        out(data.title + "\n" + data.author_name + " · " + code);
        const img = new Image();
        img.alt = "Video thumbnail";
        img.loading = "lazy";
        img.decoding = "async";
        img.width = Number(data.thumbnail_width) || 480;
        img.height = Number(data.thumbnail_height) || 360;
        img.style.height = "auto";
        img.style.width = "100%";
        img.src = data.thumbnail_url;
        el("out").append(img);
      },
    );
  if (id === 5)
    setup(
      input(
        "PDFs in selection order · 50 MB total",
        "files",
        'type=file accept=".pdf" multiple',
      ) +
        input("Pages per file · blank for all", "pages", 'placeholder="1,3,5"'),
      "Download PDF",
      async () => {
        const { PDFDocument } = await import("pdf-lib");
        const result = await PDFDocument.create();
        for (const f of files()) {
          const doc = await PDFDocument.load(await f.arrayBuffer());
          const pages = val("pages")
            ? val("pages")
                .split(",")
                .map((x) => Number(x) - 1)
            : doc.getPageIndices();
          if (
            pages.some(
              (x) => !Number.isInteger(x) || x < 0 || x >= doc.getPageCount(),
            )
          )
            throw Error("Use valid comma-separated page numbers.");
          for (const page of await result.copyPages(doc, pages))
            result.addPage(page);
        }
        download(await result.save(), "Orbit.pdf");
        note(result.getPageCount() + " pages exported.");
      },
    );
  if (id === 6) {
    let timer = 0,
      logs: string[] = [];
    setup(
      "<p>Checks one HTTPS site every minute while open. Any HTTP response counts as reachable, including error pages. Browser restrictions can block a check.</p>" +
        input("Site address", "url", 'placeholder="https://example.org"'),
      "Start checks",
      async () => {
        if (timer) {
          clearInterval(timer);
          timer = 0;
          el("go").textContent = "Start checks";
          el("url").disabled = false;
          return;
        }
        const u = new URL(val("url"));
        if (u.protocol !== "https:" || u.username || u.password)
          throw Error("Use an HTTPS URL without credentials.");
        logs = [];
        out("Checking…");
        el("url").disabled = true;
        const check = async () => {
          const t = performance.now(),
            run = timer;
          let result = "";
          try {
            await fetch(u, {
              mode: "no-cors",
              credentials: "omit",
              cache: "no-store",
              referrerPolicy: "no-referrer",
              signal: AbortSignal.any([
                abort.signal,
                AbortSignal.timeout(12000),
              ]),
            });
            result = "Reachable · " + Math.round(performance.now() - t) + " ms";
          } catch {
            result = "Blocked or unreachable";
          }
          if (run === timer) {
            logs = [
              new Date().toLocaleTimeString() + "  " + result,
              ...logs,
            ].slice(0, 10);
            out(logs.join("\n"));
          }
        };
        timer = window.setInterval(check, 60000);
        el("go").textContent = "Stop checks";
        check();
      },
    );
    stop = () => clearInterval(timer);
  }
  const source =
    input(
      "Upload PDF or TXT · overrides pasted text",
      "files",
      'type=file accept=".pdf,.txt"',
    ) + area("Or paste text", "text");
  if (id === 7 || id === 9)
    setup(
      "<p>Local keyword matching. No data is sent to an AI service.</p>" +
        source +
        (id === 7
          ? area("Job description", "query")
          : input("Question", "query")),
      id === 7 ? "Compare keywords" : "Find passages",
      async () => {
        out("");
        const doc = await read(),
          terms = words(val("query")),
          tokens = new Set(words(doc));
        if (!tokens.size || !terms.length)
          throw Error("Enter both texts with meaningful keywords.");
        if (id === 7) {
          const match = terms.filter((x) => tokens.has(x));
          out(
            Math.round((match.length / terms.length) * 100) +
              "% keyword coverage\n\nFound   " +
              (match.join(", ") || "None") +
              "\n\nMissing   " +
              (terms.filter((x) => !tokens.has(x)).join(", ") || "None"),
          );
        } else {
          const sections = (doc.match(/[^.!?\n]{1,550}[.!?]?/g) || [])
            .map((text) => {
              const set = new Set(words(text));
              return { text, score: terms.filter((x) => set.has(x)).length };
            })
            .filter((x) => x.score)
            .sort((a, b) => b.score - a.score);
          out(
            sections
              .slice(0, 3)
              .map((x) => x.text)
              .join("\n\n") || "No matching passages.",
          );
        }
      },
    );
  if (id === 8) {
    let stream: MediaStream | undefined,
      frame = 0;
    const halt = () => {
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((t) => t.stop());
      stream = undefined;
    };
    stop = halt;
    setup(
      "<p>One slide per line. Move on the right to advance or left to go back. Detects motion, including background movement. Video stays local.</p>" +
        area("Slide text", "slides") +
        "<video muted playsinline hidden></video>",
      "Start camera",
      async () => {
        const v = root.querySelector("video")!;
        if (stream) {
          halt();
          v.hidden = true;
          el("go").textContent = "Start camera";
          return;
        }
        const slides = val("slides").split("\n").filter(Boolean);
        if (slides.length < 2) throw Error("Add at least two lines.");
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        if (abort.signal.aborted) {
          halt();
          return;
        }
        v.srcObject = stream;
        v.hidden = false;
        await v.play();
        el("go").textContent = "Stop camera";
        const c = document.createElement("canvas");
        c.width = 80;
        c.height = 60;
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        let prev: Uint8ClampedArray | undefined,
          last = 0,
          index = 0;
        const display = () =>
          out(index + 1 + " / " + slides.length + "   " + slides[index]);
        display();
        function tick(t: number) {
          if (!stream) return;
          ctx.drawImage(v, 0, 0, 80, 60);
          const data = ctx.getImageData(0, 0, 80, 60).data;
          if (prev && t - last > 1100) {
            let diff = 0;
            for (let i = 0; i < data.length; i += 4)
              if (Math.abs(data[i + 1] - prev[i + 1]) > 36)
                diff += (i / 4) % 80 < 40 ? 1 : -1;
            if (Math.abs(diff) > 140) {
              index = Math.min(
                slides.length - 1,
                Math.max(0, index + Math.sign(diff)),
              );
              display();
              last = t;
            }
          }
          prev = data;
          frame = requestAnimationFrame(tick);
        }
        frame = requestAnimationFrame(tick);
      },
    );
  }
  return () => {
    abort.abort();
    stop();
  };
}
