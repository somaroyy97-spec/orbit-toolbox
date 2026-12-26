import { record, fault, tap } from "./activity";
import { zipSync } from "fflate";
export function input(label: string, id: string, extra = "") {
  return "<label>" + label + '<input id="' + id + '" ' + extra + "></label>";
}
export const num = (
  label: string,
  id: string,
  v: number,
  min = 0,
  max = 10000,
) =>
  input(
    label,
    id,
    "type=number required value=" +
      v +
      " min=" +
      min +
      " max=" +
      max +
      " step=any",
  );
export const choose = (label: string, id: string, options: string[]) =>
  "<label>" +
  label +
  '<select id="' +
  id +
  '">' +
  options.map((x) => "<option>" + x + "</option>").join("") +
  "</select></label>";
export const strip = (...items: string[]) =>
  '<div class="strip">' + items.join("") + "</div>";
export const info = (s: string) => "<small>" + s + "</small>";
export const textArea = (label: string, id: string) =>
  "<label>" + label + '<textarea id="' + id + '"></textarea></label>';
export function surface(w: number, h: number) {
  if (
    !Number.isFinite(w + h) ||
    w < 1 ||
    h < 1 ||
    w * h > 24000000 ||
    Math.max(w, h) > 16000
  )
    throw Error("Reduce dimensions to 24 megapixels or less.");
  const c = document.createElement("canvas");
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
}
export async function bytes(
  c: HTMLCanvasElement,
  type = "image/png",
  quality = 0.9,
) {
  const blob = await new Promise<Blob | null>((resolve) =>
    c.toBlob(resolve, type, quality),
  );
  if (!blob || blob.type !== type)
    throw Error("This browser cannot export the selected format.");
  return new Uint8Array(await blob.arrayBuffer());
}
export function pack(data: Record<string, Uint8Array>) {
  return zipSync(data, { level: 0 });
}
export type Kit = ReturnType<typeof kit>;
type Chain = (name: string, file: File) => void;
function kit(
  root: HTMLElement,
  msg: HTMLElement,
  tool: string,
  initial: File[] | undefined,
  chain: Chain,
) {
  const stop = new AbortController();
  const { signal } = stop;
  let url = "",
    files: File[] = [],
    version = 0;
  const get = (id: string) => root.querySelector<HTMLInputElement>("#" + id)!;
  const val = (id: string) => get(id).value.trim();
  const number = (id: string) => {
    const v = get(id);
    if (!v.checkValidity() || !val(id))
      throw Error(
        "Enter a valid " + v.closest("label")?.firstChild?.textContent,
      );
    return Number(v.value);
  };
  const note = (s: string) => {
    if (!signal.aborted) msg.textContent = s;
  };
  const output = () => root.querySelector<HTMLElement>("#result")!;
  function download(data: Uint8Array | Blob | string, name: string) {
    if (signal.aborted) return;
    if (url) URL.revokeObjectURL(url);
    const blob =
      data instanceof Blob
        ? data
        : new Blob([typeof data === "string" ? data : new Uint8Array(data)]);
    url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.className = "save";
    a.textContent =
      "Download " + name + "  ·  " + (blob.size / 1024).toFixed(1) + " KB";
    output().append(a);
    a.onclick = () => {
      record(tool, name, blob.size);
      tap();
    };
    const ext = name.split(".").pop()?.toLowerCase() || "";
    const type = (
      {
        pdf: "application/pdf",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
      } as Record<string, string>
    )[ext];
    if (type && localStorage.getItem("orbit.preview") === "1") {
      const preview = document.createElement("div");
      preview.className = "outputPreview";
      output().prepend(preview);
      if (ext === "pdf") {
        preview.textContent = "Rendering first page…";
        void import("./pages")
          .then(async (m) => {
            const doc = await m.load(new File([blob], name, { type }));
            try {
              const { c } = await m.raster(doc, 1, 1);
              if (preview.isConnected && !signal.aborted)
                preview.replaceChildren("Page 1 of " + doc.numPages, c);
            } finally {
              await doc.loadingTask.destroy();
            }
          })
          .catch(() => {
            preview.textContent =
              "Preview unavailable. Download to inspect this file.";
          });
      } else {
        const img = new Image();
        img.src = url;
        img.alt = name;
        preview.append(img);
      }
    } else a.click();
    if (type && blob.size <= 5e7) {
      const next = document.createElement("div");
      next.className = "next";
      next.append("Continue with");
      for (const action of ext === "pdf"
        ? ["Compress PDF", "Watermark PDF", "Page numbers", "Rotate PDF"]
        : [
            "Compress image",
            "Convert to JPG",
            "Watermark image",
            "Resize image",
            "JPG to PDF",
          ]) {
        if (action === tool) continue;
        const b = document.createElement("button");
        b.textContent = action;
        b.onclick = () => chain(action, new File([blob], name, { type }));
        next.append(b);
      }
      output().append(next);
    }
  }
  function batch(items: Record<string, Uint8Array>, name: string) {
    const names = Object.keys(items);
    if (!names.length) throw Error("No output found.");
    if (names.length === 1) download(items[names[0]], names[0]);
    else download(pack(items), name + ".zip");
  }
  function fail(e: unknown) {
    if (!signal.aborted && !(e instanceof Error && e.message === "Cancelled."))
      fault("tool");
    note(
      e instanceof Error
        ? e.message
        : "Unable to complete. Check the selected file.",
    );
  }
  function form(
    accept: string,
    multiple: boolean,
    html: string,
    label: string,
    run: (files: File[]) => Promise<void> | void,
    onFiles?: (files: File[]) => Promise<void> | void,
  ) {
    root.innerHTML =
      (accept
        ? input(
            multiple
              ? "Add files · up to 50 MB total"
              : "Select file · up to 50 MB",
            "pick",
            'type=file accept="' + accept + '" ' + (multiple ? "multiple" : ""),
          ) + '<div class="queue" id="queue"></div>'
        : "") +
      html +
      '<button id="run" class="primary">' +
      label +
      '</button><div class="fields" id="result"></div>';
    const go = get("run");
    let busy = false;
    async function refresh() {
      const rev = ++version;
      note("");
      output().replaceChildren();
      const q = get("queue");
      q.replaceChildren();
      files.forEach((file, i) => {
        const row = document.createElement("div"),
          span = document.createElement("span");
        span.textContent = file.name;
        row.append(span);
        for (const op of multiple ? ["↑", "↓", "×"] : ["×"]) {
          const b = document.createElement("button");
          b.textContent = op;
          b.ariaLabel =
            (
              { "↑": "Move up", "↓": "Move down", "×": "Remove" } as Record<
                string,
                string
              >
            )[op] +
            " " +
            file.name;
          const to = i + (op === "↑" ? -1 : 1);
          b.disabled = op !== "×" && !files[to];
          b.onclick = () => {
            if (busy) return;
            if (op === "×") files.splice(i, 1);
            else [files[to], files[i]] = [files[i], files[to]];
            refresh();
          };
          row.append(b);
        }
        q.append(row);
      });
      go.disabled = true;
      try {
        await onFiles?.([...files]);
      } catch (e) {
        fail(e);
      } finally {
        if (rev === version) go.disabled = false;
      }
    }
    function add(f: File[]) {
      if (busy || !f.length) return;
      const list = multiple ? [...files, ...f] : f.slice(0, 1);
      if (list.reduce((n, f) => n + f.size, 0) > 50000000) {
        note("Choose up to 50 MB total.");
        return;
      }
      files = list;
      refresh();
    }
    if (accept) {
      const pick = get("pick");
      const hint = document.createElement("small");
      hint.textContent = "Drop files here or paste from the clipboard";
      pick.after(hint);
      const receive = (list: File[]) => {
        if (!multiple && list.length > 1) {
          note("Choose one file at a time.");
          return;
        }
        const types = accept
          .toLowerCase()
          .split(",")
          .map((t) => t.trim());
        if (
          list.some(
            (f) =>
              !types.some((t) =>
                t.startsWith(".")
                  ? f.name.toLowerCase().endsWith(t) ||
                    (t === ".pdf" && f.type === "application/pdf")
                  : t.endsWith("/*")
                    ? f.type.startsWith(t.slice(0, -1))
                    : f.type === t,
              ),
          )
        ) {
          note("Accepted files: " + accept);
          return;
        }
        add(list);
      };
      root.addEventListener(
        "dragover",
        (e) => {
          e.preventDefault();
          pick.classList.add("dragging");
        },
        { signal },
      );
      root.addEventListener(
        "dragleave",
        () => pick.classList.remove("dragging"),
        { signal },
      );
      root.addEventListener(
        "drop",
        (e) => {
          e.preventDefault();
          pick.classList.remove("dragging");
          receive(Array.from(e.dataTransfer?.files || []));
        },
        { signal },
      );
      document.addEventListener(
        "paste",
        (e) => {
          if (e.clipboardData?.files.length) {
            e.preventDefault();
            receive(Array.from(e.clipboardData.files));
          }
        },
        { signal },
      );
      if (initial?.length) {
        const batch = initial;
        initial = undefined;
        queueMicrotask(() => {
          if (!signal.aborted) receive(batch);
        });
      }
      pick.onchange = () => {
        receive(Array.from(pick.files || []));
        pick.value = "";
      };
    }
    go.onclick = async () => {
      if (busy) return;
      busy = true;
      const loading = document.createElement("progress");
      loading.ariaLabel = "Processing files";
      go.after(loading);
      go.disabled = true;
      output().replaceChildren();
      note("Working…");
      try {
        if (accept && !files.length && !get("optional"))
          throw Error("Choose a file first.");
        await run([...files]);
        if (msg.textContent === "Working…") note("Done.");
      } catch (e) {
        fail(e);
      } finally {
        go.disabled = false;
        loading.remove();
        busy = false;
      }
    };
    return add;
  }
  return {
    root,
    get,
    val,
    number,
    form,
    note,
    fail,
    download,
    batch,
    output,
    signal,
    close: () => {
      stop.abort();
      if (url) URL.revokeObjectURL(url);
    },
  };
}
export function workspace(
  name: string,
  root: HTMLElement,
  msg: HTMLElement,
  category: number,
  initial: File[] | undefined,
  chain: Chain,
) {
  const ctx = kit(root, msg, name, initial, chain);
  root.innerHTML =
    '<div class="skeleton" role="status" aria-label="Loading tool"><i></i><i></i><i></i></div>';
  const module =
    category === 10
      ? import("./media")
      : name.startsWith("HTML")
        ? import("./web")
        : category === 7
          ? import("./image")
          : import("./pdf");
  module
    .then((m) => {
      if (!ctx.signal.aborted) m.open(name, ctx);
    })
    .catch((err) => {
      if (!ctx.signal.aborted) {
        root.textContent = "Close and reopen this tool to retry.";
        ctx.fail(err);
      }
    });
  return ctx.close;
}
