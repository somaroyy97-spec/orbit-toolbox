import {
  Kit,
  strip,
  choose,
  input,
  num,
  info,
  bytes,
  surface,
} from "./workspace";
export const stampFields = () =>
  input("Text", "stamp", 'value="Orbit"') +
  input(
    "Optional logo instead of text",
    "logo",
    'type=file accept="image/png,image/jpeg"',
  ) +
  strip(
    choose("Position", "position", [
      "Center",
      "Top left",
      "Top right",
      "Bottom left",
      "Bottom right",
      "Bottom center",
    ]),
    num("Opacity %", "opacity", 55, 1, 100),
    num("Size", "size", 36, 4, 400),
  ) +
  strip(
    choose("Typeface", "font", ["sans-serif", "serif", "monospace"]),
    input("Color", "color", 'type=color value="#333333"'),
  );
export async function stamp(c: HTMLCanvasElement, k: Kit, scale = 1) {
  const g = c.getContext("2d")!,
    s = k.number("size") * scale,
    pos = k.val("position"),
    f = k.get("logo").files?.[0];
  g.save();
  g.globalAlpha = k.number("opacity") / 100;
  g.font = "bold " + s + "px " + k.val("font");
  g.fillStyle = k.val("color");
  g.textBaseline = "top";
  const logo = f && (await createImageBitmap(f)),
    w = logo
      ? (s * 2 * logo.width) / logo.height
      : g.measureText(k.val("stamp")).width,
    h = logo ? s * 2 : s;
  const x = pos.includes("right")
      ? c.width - w - 18
      : pos.includes("left")
        ? 18
        : (c.width - w) / 2,
    y = pos.includes("Top")
      ? 18
      : pos.includes("Bottom")
        ? c.height - h - 18
        : (c.height - h) / 2;
  if (logo) {
    g.drawImage(logo, x, y, w, h);
    logo.close();
  } else g.fillText(k.val("stamp"), x, y);
  g.restore();
}
export type Box = { x: number; y: number; w: number; h: number };
export function drag(
  c: HTMLCanvasElement,
  done: (box: Box, path: number[][]) => void,
  paint: () => void,
  free = () => false,
) {
  let path: number[][] = [];
  const xy = (e: PointerEvent) => {
    const r = c.getBoundingClientRect();
    return [
      Math.max(
        0,
        Math.min(c.width, ((e.clientX - r.left) * c.width) / r.width),
      ),
      Math.max(
        0,
        Math.min(c.height, ((e.clientY - r.top) * c.height) / r.height),
      ),
    ];
  };
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId);
    path = [xy(e)];
  };
  c.onpointermove = (e) => {
    if (!path.length) return;
    path.push(xy(e));
    paint();
    const g = c.getContext("2d")!;
    g.save();
    g.strokeStyle = "#fb4318";
    g.lineWidth = Math.max(2, c.width / 300);
    const [x, y] = path[0],
      [u, v] = path[path.length - 1];
    if (free()) {
      g.beginPath();
      path.forEach(([a, b]) => g.lineTo(a, b));
      g.stroke();
    } else g.strokeRect(x, y, u - x, v - y);
    g.restore();
  };
  c.onpointercancel = () => {
    path = [];
    paint();
  };
  c.onpointerup = (e) => {
    if (!path.length) return;
    const [x, y] = path[0],
      [u, v] = xy(e);
    const points = path;
    path = [];
    done(
      {
        x: Math.min(x, u),
        y: Math.min(y, v),
        w: Math.abs(x - u),
        h: Math.abs(y - v),
      },
      points,
    );
    paint();
  };
}
export function open(name: string, k: Kit) {
  const { get, val, number, form, root, note } = k;
  const settings: Record<string, string> = {
    "Compress image": strip(
      num("Quality %", "quality", 75, 1, 100),
      choose("Format", "type", ["WebP", "JPEG"]),
    ),
    "Upscale image":
      choose("Scale", "factor", ["2", "3", "4"]) +
      info("Bicubic-style browser resampling. No generated details."),
    "Remove background":
      choose("Mode", "method", ["Color selection", "Portrait cutout"]) +
      info(
        "Click a background color in the preview. All matching pixels become transparent.",
      ) +
      strip(
        input("Background", "bg", 'type=color value="#ffffff"'),
        num("Tolerance", "tolerance", 40, 0, 440),
      ),
    "Meme generator":
      input("Top caption", "top") +
      input("Bottom caption", "bottom") +
      num("Text size (% of width)", "percent", 8, 1, 30),
    "Photo editor": strip(
      ...["Brightness", "Contrast", "Saturation", "Grayscale"].map((label, i) =>
        num(label + " %", "fx" + i, i === 3 ? 0 : 100, 0, i === 3 ? 100 : 300),
      ),
    ),
    "Resize image":
      strip(
        num("Width (px)", "width", 1000, 1, 16000),
        num("Height (px)", "height", 1000, 1, 16000),
      ) +
      '<label><input type=checkbox id="lock" checked>Keep proportions</label>',
    "Rotate image": strip(
      choose("Degrees clockwise", "angle", ["90", "180", "270", "0"]),
      choose("Flip", "flip", ["None", "Horizontal", "Vertical"]),
    ),
    "Convert from JPG": choose("Output", "type", ["WebP", "PNG"]),
    "Convert to JPG": num("JPEG quality %", "quality", 92, 1, 100),
    "Watermark image": stampFields(),
    "Crop image": info("Drag to select the area to keep."),
    "Blur face":
      '<button class="subtle" id="detect">Detect faces</button>' +
      info(
        "Drag rectangles over faces. Check every region before sharing. Blur is cosmetic and does not guarantee anonymity.",
      ) +
      num("Blur radius (px)", "radius", 22, 3, 120),
  };
  const manual = ["Crop image", "Blur face", "Remove background"].includes(
    name,
  );
  let source: ImageBitmap | undefined,
    boxes: Box[] = [],
    version = 0;
  const html =
    settings[name] +
    '<canvas id="preview" hidden></canvas>' +
    (manual ? '<button id="undo">Undo region</button>' : "") +
    '<button class="subtle" id="show">Preview changes</button>';
  const render = async (im: ImageBitmap) => {
    let { width: w, height: h } = im,
      x = 0,
      y = 0,
      sw = w,
      sh = h;
    if (name === "Crop image") {
      const b = boxes.at(-1);
      if (!b) throw Error("Drag a crop first.");
      x = b.x;
      y = b.y;
      sw = w = b.w;
      sh = h = b.h;
    }
    if (name === "Upscale image") {
      w *= number("factor");
      h *= number("factor");
    }
    if (name === "Resize image") {
      w = number("width");
      h = get("lock").checked ? (w * sh) / sw : number("height");
    }
    const angle = get("angle") ? number("angle") : 0,
      turn = angle % 180 !== 0;
    const c = surface(turn ? h : w, turn ? w : h),
      g = c.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    const type = get("type")
      ? val("type")
      : ["Convert to JPG", "Compress image"].includes(name)
        ? "JPEG"
        : "PNG";
    if (type === "JPEG") {
      g.fillStyle = "white";
      g.fillRect(0, 0, c.width, c.height);
    }
    g.save();
    g.translate(c.width / 2, c.height / 2);
    g.rotate((angle * Math.PI) / 180);
    if (get("flip"))
      g.scale(
        val("flip") === "Horizontal" ? -1 : 1,
        val("flip") === "Vertical" ? -1 : 1,
      );
    if (name === "Photo editor")
      g.filter = ["brightness", "contrast", "saturate", "grayscale"]
        .map((s, i) => s + "(" + number("fx" + i) + "%)")
        .join(" ");
    g.drawImage(im, x, y, sw, sh, -w / 2, -h / 2, w, h);
    g.restore();
    if (name === "Remove background" && val("method") === "Portrait cutout") {
      note("Loading portrait model…");
      const { mask } = await (await import("./vision")).detect("portrait", im);
      g.globalCompositeOperation = "destination-in";
      g.drawImage(mask, 0, 0, c.width, c.height);
      g.globalCompositeOperation = "source-over";
    } else if (name === "Remove background") {
      const img = g.getImageData(0, 0, w, h),
        a = img.data,
        ref = val("bg")
          .match(/\w\w/g)!
          .map((v) => parseInt(v, 16)),
        d = number("tolerance");
      for (let i = 0; i < a.length; i += 4)
        if (
          Math.hypot(a[i] - ref[0], a[i + 1] - ref[1], a[i + 2] - ref[2]) <= d
        )
          a[i + 3] = 0;
      g.putImageData(img, 0, 0);
    }
    if (name === "Meme generator") {
      const size = (w * number("percent")) / 100;
      g.font = "900 " + size + "px sans-serif";
      g.textAlign = "center";
      g.fillStyle = "white";
      g.strokeStyle = "black";
      g.lineWidth = size * 0.1;
      for (const [i, line] of [val("top"), val("bottom")].entries()) {
        const y = i ? h - size * 0.32 : size * 1.1;
        g.strokeText(line, w / 2, y, w * 0.92);
        g.fillText(line, w / 2, y, w * 0.92);
      }
    }
    if (name === "Blur face") {
      if (!boxes.length) throw Error("Select a face first.");
      for (const b of boxes) {
        g.save();
        g.beginPath();
        g.rect(b.x, b.y, b.w, b.h);
        g.clip();
        g.filter = "blur(" + number("radius") + "px)";
        g.drawImage(im, 0, 0);
        g.restore();
      }
    }
    if (name === "Watermark image") await stamp(c, k);
    return { c, type };
  };
  form(
    name === "Convert from JPG" ? "image/jpeg" : "image/*",
    !manual,
    html,
    "Export image",
    async (files) => {
      if (
        name === "Compress image" &&
        val("type") === "WebP" &&
        typeof OffscreenCanvas !== "undefined" &&
        typeof OffscreenCanvas.prototype.convertToBlob === "function"
      )
        return webpQueue(files, number("quality") / 100, k);
      const result: Record<string, Uint8Array> = {};
      for (const [i, f] of files.entries()) {
        const im = await createImageBitmap(f);
        try {
          const { c, type } = await render(im);
          const ext = type.toLowerCase();
          result["image-" + (i + 1) + "." + (ext === "jpeg" ? "jpg" : ext)] =
            await bytes(
              c,
              "image/" + ext,
              get("quality") ? number("quality") / 100 : 0.93,
            );
        } finally {
          im.close();
        }
      }
      k.batch(result, "images");
      note("Exported " + files.length + " image(s).");
    },
    async (files) => {
      const seq = ++version;
      source?.close();
      source = undefined;
      boxes = [];
      preview.hidden = true;
      k.output().replaceChildren();
      if (!files.length) return;
      const im = await createImageBitmap(files[0]);
      if (version !== seq || k.signal.aborted) {
        im.close();
        return;
      }
      source = im;
      if (get("width")) {
        get("width").value = String(im.width);
        get("height").value = String(im.height);
      }
      const scale = Math.min(1, 1000 / Math.max(im.width, im.height));
      preview.width = im.width * scale;
      preview.height = im.height * scale;
      preview.hidden = false;
      paint();
      note(im.width + " × " + im.height + " px");
    },
  );
  const preview = root.querySelector("canvas")!;
  function paint() {
    if (!source) return;
    const g = preview.getContext("2d")!;
    g.clearRect(0, 0, preview.width, preview.height);
    g.drawImage(source, 0, 0, preview.width, preview.height);
    g.save();
    g.scale(preview.width / source.width, preview.height / source.height);
    g.strokeStyle = "#fb4318";
    g.lineWidth = source.width / 200;
    for (const b of boxes) g.strokeRect(b.x, b.y, b.w, b.h);
    g.restore();
  }
  if (get("detect"))
    get("detect").onclick = async () => {
      if (!source) return note("Choose an image first.");
      const before = source;
      try {
        note("Detecting faces locally…");
        const result = await (await import("./vision")).detect("face", source);
        if (before !== source || k.signal.aborted) return;
        boxes.push(...result.boxes);
        paint();
        note(
          result.boxes.length +
            " faces detected. Drag to add any missed areas.",
        );
      } catch {
        k.note("Face detection unavailable. Drag manually to select faces.");
      }
    };
  if (manual) {
    drag(
      preview,
      (b) => {
        if (!source) return;
        if (get("bg")) {
          const pixels = preview
            .getContext("2d")!
            .getImageData(b.x, b.y, 1, 1).data;
          get("bg").value =
            "#" +
            Array.from(pixels.slice(0, 3))
              .map((v) => v.toString(16).padStart(2, "0"))
              .join("");
          return;
        }
        if (b.w < 2 || b.h < 2) return;
        if (name === "Crop image") boxes = [];
        const a = source.width / preview.width,
          d = source.height / preview.height;
        boxes.push({ x: b.x * a, y: b.y * d, w: b.w * a, h: b.h * d });
      },
      paint,
    );
    get("undo").onclick = () => {
      boxes.pop();
      paint();
      k.output().replaceChildren();
    };
  }
  if (get("width"))
    for (const id of ["width", "height"])
      get(id).oninput = () => {
        if (!source || !get("lock").checked) return;
        let w = id === "width";
        get(w ? "height" : "width").value = String(
          Math.round(
            Number(val(id)) *
              (w ? source.height / source.width : source.width / source.height),
          ),
        );
      };
  get("show").onclick = async () => {
    try {
      if (!source) throw Error("Choose an image.");
      const { c } = await render(source);
      k.output().replaceChildren(c);
      c.scrollIntoView({ block: "nearest" });
      note(c.width + " × " + c.height + " px");
    } catch (e) {
      k.fail(e);
    }
  };
  k.signal.addEventListener("abort", () => source?.close());
}

async function webpQueue(files: File[], quality: number, k: Kit) {
  const job = new AbortController();
  const signal = AbortSignal.any([job.signal, k.signal]);
  const controls = document.createElement("div");
  controls.className = "next";
  controls.innerHTML = "<button>Pause</button><button>Cancel</button>";
  const [pause, cancel] = controls.querySelectorAll("button");
  const progress = k.root.querySelector("progress")!;
  progress.max = files.length;
  progress.value = 0;
  progress.after(controls);
  let paused = false,
    wake: (() => void) | undefined;
  pause.onclick = () => {
    paused = !paused;
    pause.textContent = paused ? "Resume" : "Pause";
    if (!paused) wake?.();
    else k.note("Pausing after this photo…");
  };
  cancel.onclick = () => job.abort(Error("Cancelled."));
  signal.addEventListener("abort", () => wake?.(), { once: true });
  const worker = new Worker("./photo-worker.js", { type: "module" });
  const results: Record<string, Uint8Array> = {};
  try {
    for (const [i, file] of files.entries()) {
      if (paused && !signal.aborted) {
        k.note("Paused · " + i + " of " + files.length);
        await new Promise<void>((resolve) => {
          wake = resolve;
        });
      }
      signal.throwIfAborted();
      k.note("Compressing photo " + (i + 1) + " of " + files.length);
      const blob = await new Promise<Blob>((resolve, reject) => {
        const abort = () => finish(undefined, "Cancelled.");
        const timeout = setTimeout(
          () => finish(undefined, "Photo processing timed out."),
          45000,
        );
        function finish(output?: Blob, error?: string) {
          clearTimeout(timeout);
          signal.removeEventListener("abort", abort);
          if (output) resolve(output);
          else reject(Error(error || "Photo processing failed."));
        }
        signal.addEventListener("abort", abort, { once: true });
        worker.onmessage = ({ data }) => finish(data.output, data.error);
        worker.onerror = () =>
          finish(undefined, "Photo worker unavailable. Try JPEG.");
        worker.postMessage({ file, quality });
      });
      results["image-" + (i + 1) + ".webp"] = new Uint8Array(
        await blob.arrayBuffer(),
      );
      progress.value = i + 1;
    }
    signal.throwIfAborted();
    k.batch(results, "images");
    k.note("Exported " + files.length + " image(s).");
  } finally {
    controls.remove();
    worker.terminate();
  }
}
