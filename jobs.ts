import { privateMode } from "./activity";
type Job = {
  id: string;
  created: number;
  file: File;
  rotate: boolean;
  mark: string;
  format: string;
  width: number;
  quality: number;
  numbered: boolean;
  result?: File;
  error?: string;
};
let dbPromise: Promise<IDBDatabase> | undefined;
function database() {
  return (dbPromise ??= new Promise<IDBDatabase>((ok, no) => {
    const req = indexedDB.open("orbit-queue", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("jobs", { keyPath: "id" });
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  }));
}
async function transaction<T>(
  action: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const db = await database();
  return new Promise<T>((ok, no) => {
    const tx = db.transaction("jobs", "readwrite"),
      req = action(tx.objectStore("jobs"));
    tx.oncomplete = () => ok(req.result);
    tx.onabort = () => no(tx.error);
    tx.onerror = () => no(tx.error);
  });
}
const all = async () =>
  ((await transaction((s) => s.getAll())) as Job[]).sort(
    (a, b) => a.created - b.created,
  );
let worker: Worker | undefined,
  current = "",
  running = false;
let refresh = async () => {};
const paused = () => localStorage.getItem("orbit.paused") === "1";
function convert(job: Job) {
  return new Promise<File>((ok, no) => {
    const w = (worker = new Worker("/job-worker.js", { type: "module" }));
    const timeout = setTimeout(() => {
      w.terminate();
      no(Error("Processing timed out."));
    }, 120000);
    w.onmessage = (e) => {
      clearTimeout(timeout);
      e.data.error ? no(Error(e.data.error)) : ok(e.data);
    };
    w.onerror = () => {
      clearTimeout(timeout);
      no(Error("Worker unavailable. Try again."));
    };
    w.postMessage(job);
  });
}
export async function runQueue() {
  if (running || paused() || privateMode()) return;
  running = true;
  async function process() {
    while (!paused() && !privateMode()) {
      const job = (await all()).find((j) => !j.error && !j.result);
      if (!job) break;
      current = job.id;
      await refresh();
      try {
        job.result = await convert(job);
      } catch (e) {
        job.error = e instanceof Error ? e.message : "Could not process.";
      } finally {
        worker?.terminate();
        worker = undefined;
        current = "";
      }
      await transaction((s) => {
        const lookup = s.get(job.id);
        lookup.onsuccess = () => {
          if (lookup.result) s.put(job);
        };
        return lookup;
      });
      await refresh();
    }
  }
  try {
    if (navigator.locks) await navigator.locks.request("orbit-batch", process);
    else await process();
  } catch {
    const n = document.getElementById("notice")!;
    n.hidden = false;
    n.textContent =
      "Queue storage unavailable. Clear some browser space and try again.";
  } finally {
    running = false;
    await refresh();
  }
}
export async function queuePanel(root: HTMLElement) {
  const view = document.createElement("div");
  view.className = "batchPanel";
  root.replaceChildren(view);
  view.innerHTML =
    '<p>Batch files stay in this browser until removed. Leave Orbit open to process in the background. After reopening, unfinished files restart automatically.</p><label>PDFs or images · up to 50 MB per batch<input type=file multiple accept=".pdf,image/*"></label><details open><summary>Workflow</summary><label class="setting">Rotate 90°<input id="turnBatch" type=checkbox></label><label>Watermark<input id="batchMark" maxlength="60" placeholder="Optional text"></label><label class="setting">Number PDF pages<input id="numberBatch" type=checkbox></label><div class="recipes"><label>Image format<select id="batchFormat"><option>webp</option><option>jpeg</option><option>png</option></select></label><label>Max width<input id="batchWidth" type=number min=1 max=16000 placeholder="Original"></label><label>Quality %<input id="batchQuality" type=number min=1 max=100 value=85></label></div></details><button class="primary" id="queueAdd">Save and queue</button><button id="pauseJobs"></button><p role="status"></p><div id="savedJobs"></div>';
  const saveRecipe = document.createElement("button");
  saveRecipe.textContent = "Save workflow";
  const forget = document.createElement("button");
  forget.textContent = "Reset workflow";
  const settings = [
    "turnBatch",
    "numberBatch",
    "batchWidth",
    "batchQuality",
    "batchFormat",
  ];
  const details = view.querySelector("details")!;
  const tip = document.createElement("small");
  tip.textContent =
    "Watermark text and filenames are excluded from saved settings.";
  details.append(tip, saveRecipe, forget);
  const get = (id: string) => view.querySelector<HTMLInputElement>("#" + id)!;
  const recipe = "orbit.workflow";
  function restore() {
    try {
      const cfg = JSON.parse(localStorage.getItem(recipe) || "{}");
      for (const id of settings) {
        const control = get(id);
        if (control.type === "checkbox") control.checked = cfg[id] === true;
        else
          control.value =
            cfg[id] ??
            (id === "batchQuality" ? "85" : id === "batchFormat" ? "webp" : "");
      }
    } catch {
      localStorage.removeItem(recipe);
    }
  }
  restore();
  saveRecipe.onclick = () => {
    if (
      !get("batchWidth").reportValidity() ||
      !get("batchQuality").reportValidity()
    )
      return;
    localStorage.setItem(
      recipe,
      JSON.stringify(
        Object.fromEntries(
          settings.map((id) => [
            id,
            get(id).type === "checkbox" ? get(id).checked : get(id).value,
          ]),
        ),
      ),
    );
    tip.textContent = "Saved on this device.";
  };
  forget.onclick = () => {
    localStorage.removeItem(recipe);
    restore();
    tip.textContent = "Default settings restored.";
  };
  const status = view.querySelector<HTMLElement>('[role="status"]')!;
  const pick = view.querySelector<HTMLInputElement>("input[type=file]")!;
  const pause = get("pauseJobs"),
    add = get("queueAdd"),
    list = get("savedJobs");
  const update = async () => {
    if (!view.isConnected) return;
    add.disabled = privateMode();
    pause.disabled = privateMode();
    pause.textContent = paused() ? "Resume queue" : "Pause after current file";
    if (privateMode())
      status.textContent =
        "Private mode prevents new jobs and pauses the queue. Remove existing files below.";
    try {
      const jobs = await all();
      list.replaceChildren();
      if (!jobs.length) list.textContent = "No saved files.";
      for (const j of jobs) {
        const row = document.createElement("div");
        row.className = "jobRow";
        const label = document.createElement("span");
        label.textContent =
          j.file.name +
          " · " +
          (j.id === current
            ? "Processing"
            : j.error || (j.result ? "Ready" : "Queued"));
        row.append(label);
        function button(text: string, fn: () => void) {
          const b = document.createElement("button");
          b.textContent = text;
          b.onclick = fn;
          row.append(b);
          return b;
        }
        if (j.result)
          button("Download", () => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(j.result!);
            a.download = j.result!.name;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 30000);
          });
        if (j.error && !privateMode())
          button("Retry", async () => {
            delete j.error;
            await transaction((s) => s.put(j));
            await update();
            void runQueue();
          });
        button("Remove", async () => {
          await transaction((s) => s.delete(j.id));
          await update();
        }).disabled = j.id === current;
        list.append(row);
      }
    } catch {
      status.textContent = "This browser does not allow persistent storage.";
      add.disabled = true;
    }
  };
  refresh = update;
  pause.onclick = () => {
    localStorage.setItem("orbit.paused", paused() ? "0" : "1");
    void update();
    void runQueue();
  };
  add.onclick = async () => {
    if (privateMode()) return;
    const files = Array.from(pick.files || []);
    if (
      !files.length ||
      files.reduce((n, f) => n + f.size, 0) > 50000000 ||
      files.some(
        (f) =>
          !f.type.startsWith("image/") &&
          !/\.pdf$/i.test(f.name) &&
          f.type !== "application/pdf",
      )
    ) {
      status.textContent = "Select up to 50 MB of PDFs or images.";
      return;
    }
    if (
      !get("batchWidth").reportValidity() ||
      !get("batchQuality").reportValidity() ||
      !get("batchQuality").value
    )
      return;
    const data = {
      rotate: get("turnBatch").checked,
      numbered: get("numberBatch").checked,
      mark: get("batchMark").value.trim(),
      format: get("batchFormat").value,
      width: Number(get("batchWidth").value),
      quality: Number(get("batchQuality").value) / 100,
    };
    if (
      files.some((f) => /\.pdf$/i.test(f.name)) &&
      !(data.rotate || data.numbered || data.mark)
    ) {
      status.textContent = "Pick rotation, numbering or a watermark for PDFs.";
      return;
    }
    add.disabled = true;
    try {
      await transaction((s) =>
        files
          .map((file, i) =>
            s.add({
              ...data,
              file,
              id: crypto.randomUUID(),
              created: Date.now() + i,
            }),
          )
          .at(-1)!,
      );
      pick.value = "";
      status.textContent = "Saved " + files.length + " file(s).";
      await update();
      void runQueue();
    } catch {
      status.textContent = "Unable to save files. Check available storage.";
      add.disabled = false;
    }
  };
  await update();
}
