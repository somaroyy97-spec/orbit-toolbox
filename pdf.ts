import { pageBounds } from "./scan";
import { pairing } from "./pair";
import { archive } from "./archive";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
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
import { load, raster, append, indices, extract } from "./pages";
import { stampFields, stamp } from "./image";
import { forms, edit } from "./edit";
import { read } from "./read";
async function qpdf(file: File, options: string[], k: Kit) {
  const input = new Uint8Array(await file.arrayBuffer());
  const worker = new Worker("./pdf-worker.js");
  try {
    return await new Promise<Uint8Array>((resolve, reject) => {
      const fail = () =>
        reject(Error("PDF engine unavailable. Try reloading the page."));
      k.signal.addEventListener("abort", fail, { once: true });
      worker.onmessage = ({ data }) => {
        if (data.error) reject(Error(data.error));
        else {
          if (data.warning)
            k.note("Recovered with warnings. Review all pages.");
          resolve(data.output);
        }
      };
      worker.onerror = fail;
      worker.postMessage({ input, options }, [input.buffer]);
    });
  } finally {
    worker.terminate();
  }
}
async function imagePDF(name: string, k: Kit) {
  const scan = name === "Scan to PDF";
  const add = k.form(
    "image/*",
    true,
    (scan
      ? '<label class="setting">Auto-crop light pages on a dark surface<input id="detectPage" type="checkbox"></label><button id="camera" class="subtle">Capture page</button><input id="shot" type="file" accept="image/*" capture="environment" hidden>'
      : "") +
      strip(
        choose("Page size", "paper", ["A4", "Letter", "Fit image"]),
        choose("Orientation", "orientation", ["Auto", "Portrait", "Landscape"]),
        num("Margin (pt)", "margin", 16, 0, 200),
      ) +
      (scan
        ? choose("Scan color", "color", [
            "Original",
            "Grayscale",
            "High contrast",
          ])
        : ""),
    "Create PDF",
    async (files) => {
      const doc = await PDFDocument.create();
      for (const f of files) {
        const im = await createImageBitmap(f);
        const box = (scan && k.get("detectPage").checked && pageBounds(im)) || {
          x: 0,
          y: 0,
          width: im.width,
          height: im.height,
        };
        const s = Math.min(1, 3400 / Math.max(box.width, box.height)),
          c = surface(box.width * s, box.height * s),
          g = c.getContext("2d")!;
        g.fillStyle = "white";
        g.fillRect(0, 0, c.width, c.height);
        if (scan)
          g.filter =
            k.val("color") === "Original"
              ? "none"
              : k.val("color") === "Grayscale"
                ? "grayscale(1)"
                : "grayscale(1) contrast(1.9)";
        g.drawImage(
          im,
          box.x,
          box.y,
          box.width,
          box.height,
          0,
          0,
          c.width,
          c.height,
        );
        im.close();
        const img = await doc.embedJpg(await bytes(c, "image/jpeg", 0.94)),
          m = k.number("margin");
        let [w, h] =
          k.val("paper") === "A4"
            ? [595, 842]
            : k.val("paper") === "Letter"
              ? [612, 792]
              : [c.width + 2 * m, c.height + 2 * m];
        const landscape =
          k.val("orientation") === "Auto"
            ? c.width > c.height
            : k.val("orientation") === "Landscape";
        if (w > h !== landscape) [w, h] = [h, w];
        const r = Math.min((w - 2 * m) / c.width, (h - 2 * m) / c.height);
        doc.addPage([w, h]).drawImage(img, {
          width: r * c.width,
          height: r * c.height,
          x: (w - r * c.width) / 2,
          y: (h - r * c.height) / 2,
        });
      }
      const data = await doc.save();
      k.download(data, scan ? "scan.pdf" : "images.pdf");
      pair?.ready(data);
      if (scan && navigator.share) {
        const f = new File([new Uint8Array(data)], "scan.pdf", {
          type: "application/pdf",
        });
        if (navigator.canShare?.({ files: [f] })) {
          const b = document.createElement("button");
          b.textContent = "Share scan";
          b.onclick = () => navigator.share({ files: [f] }).catch(k.fail);
          k.output().append(b);
        }
      }
    },
  );
  const pair = scan ? pairing(k, "scan", add) : undefined;
  if (scan) {
    k.get("camera").onclick = () => k.get("shot").click();
    k.get("shot").onchange = () => {
      add(Array.from(k.get("shot").files || []));
      k.get("shot").value = "";
    };
  }
}
async function compare(files: File[], k: Kit) {
  if (files.length !== 2) throw Error("Choose exactly two PDFs.");
  const docs = await Promise.all(files.map(load));
  const count = Math.max(...docs.map((d) => d.numPages));
  const row = document.createElement("div");
  row.className = "row";
  const stage = document.createElement("div");
  const prev = document.createElement("button"),
    next = document.createElement("button"),
    label = document.createElement("span");
  prev.textContent = "Previous";
  next.textContent = "Next";
  row.append(prev, label, next);
  k.output().append(row, stage);
  let page = 1;
  async function draw(n: number) {
    if (n < 1 || n > count) return;
    page = n;
    prev.disabled = next.disabled = true;
    const pair = document.createElement("div");
    pair.className = "pair";
    stage.replaceChildren(pair);
    const both = await Promise.all(
      docs.map(async (d) =>
        n <= d.numPages ? (await raster(d, n, 1)).c : null,
      ),
    );
    both.forEach((c) => {
      const node = document.createElement("div");
      node.append(c || "Missing page");
      pair.append(node);
    });
    label.textContent = n + " / " + count;
    prev.disabled = n === 1;
    next.disabled = n === count;
    const [a, b] = both;
    if (!a || !b) {
      k.note("Page missing in one document.");
      return;
    }
    const c = surface(a.width, a.height),
      g = c.getContext("2d")!;
    g.drawImage(b, 0, 0, a.width, a.height);
    const aa = a.getContext("2d")!.getImageData(0, 0, a.width, a.height),
      bb = g.getImageData(0, 0, a.width, a.height);
    let diff = 0;
    for (let i = 0; i < aa.data.length; i += 4) {
      if (
        Math.abs(aa.data[i] - bb.data[i]) +
          Math.abs(aa.data[i + 1] - bb.data[i + 1]) +
          Math.abs(aa.data[i + 2] - bb.data[i + 2]) >
        80
      ) {
        aa.data[i] = 255;
        aa.data[i + 1] = 50;
        aa.data[i + 2] = 0;
        diff++;
      } else aa.data[i + 3] = 75;
    }
    g.putImageData(aa, 0, 0);
    stage.append("Changes in orange", c);
    k.note(
      diff +
        " differing pixels at preview resolution." +
        (a.width !== b.width || a.height !== b.height
          ? " Page dimensions differ."
          : ""),
    );
  }
  prev.onclick = () => draw(page - 1).catch(k.fail);
  next.onclick = () => draw(page + 1).catch(k.fail);
  await draw(1);
}
async function ocr(f: File, k: Kit) {
  const { createWorker } = (await import("tesseract.js")).default;
  const doc = await load(f),
    out = await PDFDocument.create(),
    font = await out.embedFont(StandardFonts.Helvetica);
  const worker = await createWorker("eng", 1, {
    workerPath: location.origin + "/ocr-worker.js",
    corePath: location.origin + "/tesseract-core-lstm.wasm.js",
    langPath: location.origin,
    workerBlobURL: false,
  });
  try {
    for (let n = 1; n <= doc.numPages; n++) {
      if (k.signal.aborted) return;
      k.note("Recognizing page " + n + " / " + doc.numPages);
      const { c, w, h, factor } = await raster(doc, n, 2);
      const { data } = await worker.recognize(
        c,
        {},
        { blocks: true, text: true },
      );
      const p = await append(out, c, w, h, 0.93);
      for (const b of data.blocks || [])
        for (const a of b.paragraphs)
          for (const l of a.lines)
            for (const word of l.words) {
              const { x0, y0, x1, y1 } = word.bbox;
              const text = word.text.replace(/[^\x20-\x7e]/g, "");
              if (text)
                p.drawText(text, {
                  x: x0 / factor,
                  y: h - y1 / factor,
                  font,
                  size: Math.max(
                    1,
                    Math.min(
                      (y1 - y0) / factor,
                      (x1 - x0) / factor / font.widthOfTextAtSize(text, 1),
                    ),
                  ),
                  opacity: 0,
                });
            }
    }
    k.download(await out.save(), "searchable.pdf");
    k.note("OCR finished. Review recognized text for errors.");
  } finally {
    await worker.terminate();
    doc.cleanup();
  }
}
export function open(name: string, k: Kit) {
  const { val, number, form, download, batch, note } = k;
  if (name === "JPG to PDF" || name === "Scan to PDF") {
    void imagePDF(name, k);
    return;
  }
  if (name === "PDF to PDF/A") return archive(k);
  if (["Word to PDF", "Excel to PDF", "PowerPoint to PDF"].includes(name)) {
    import("./office")
      .then((m) => {
        if (!k.signal.aborted) m.office(name, k);
      })
      .catch(k.fail);
    return;
  }
  if (
    [
      "PDF to Word",
      "PDF to Excel",
      "PDF to PowerPoint",
      "AI Summarizer",
      "Translate PDF",
      "PDF to Markdown",
    ].includes(name)
  )
    return read(name, k);
  if (["Edit PDF", "Redact PDF", "Sign PDF", "Crop PDF"].includes(name))
    return edit(name, k);
  if (name === "PDF Forms") return forms(k);
  const selected = input(
    "Page numbers or ranges · blank for all",
    "pages",
    'placeholder="1,3-5"',
  );
  const settings: Record<string, string> = {
    "Merge PDF": info(
      "Add two or more PDFs. Use the arrows to change their order.",
    ),
    "Split PDF": input(
      "One output per comma-separated group · blank for single pages",
      "ranges",
      'placeholder="1-3,4,5-8"',
    ),
    "Organize PDF":
      info(
        "Add PDFs in order. Page numbers refer to the combined sequence. Omit pages to remove them, repeat to duplicate, or use 5-1 to reverse.",
      ) + selected,
    "Rotate PDF":
      choose("Clockwise rotation", "angle", ["90", "180", "270"]) + selected,
    "Compare PDF": info(
      "Add two versions. Page differences are shown below the side-by-side view.",
    ),
    "OCR PDF": info(
      "Local English OCR. The output contains a flattened page image and a searchable text layer.",
    ),
    "Compress PDF":
      choose("Mode", "mode", [
        "Lossless · preserve text",
        "Smaller · flatten to JPEG",
      ]) + num("JPEG quality % (flattened only)", "quality", 72, 10, 100),
    "Protect PDF":
      input(
        "New password · at least 8 characters",
        "password",
        "type=password autocomplete=new-password",
      ) +
      input(
        "Confirm password",
        "confirm",
        "type=password autocomplete=new-password",
      ),
    "Unlock PDF":
      input("Current password", "password", "type=password autocomplete=off") +
      info(
        "Only for files you are authorized to decrypt. A correct password is required.",
      ),
    "Repair PDF": info(
      "Rebuild cross-references and recover readable objects where possible.",
    ),
    "PDF to JPG":
      choose("Export", "mode", ["Page images", "Embedded photos"]) + selected,
    "Watermark PDF":
      stampFields() + selected + info("Flattens pages to apply the mark."),
    "Page numbers":
      strip(
        num("First number", "start", 1),
        choose("Position", "pos", [
          "Bottom center",
          "Bottom right",
          "Top right",
          "Top center",
          "Bottom left",
          "Top left",
        ]),
        choose("Font", "font", ["Helvetica", "Times-Roman", "Courier"]),
        num("Size (pt)", "size", 12, 5, 72),
      ) + selected,
  };
  form(
    ".pdf",
    ["Merge PDF", "Organize PDF", "Rotate PDF", "Compare PDF"].includes(name),
    settings[name] || "",
    name === "Compare PDF" ? "Compare pages" : name,
    async (files) => {
      const f = files[0];
      if (name === "Compare PDF") return compare(files, k);
      if (name === "OCR PDF") return ocr(f, k);
      if (
        name === "Repair PDF" ||
        name === "Protect PDF" ||
        name === "Unlock PDF" ||
        (name === "Compress PDF" && val("mode").startsWith("Lossless"))
      ) {
        let options: string[] = [];
        if (name === "Protect PDF") {
          const pass = k.get("password").value;
          if (pass.length < 8 || pass !== k.get("confirm").value)
            throw Error("Use matching passwords with at least 8 characters.");
          options = ["--encrypt", pass, pass, "256", "--"];
        } else if (name === "Unlock PDF") {
          const pass = k.get("password").value;
          if (!pass) throw Error("Enter your existing password.");
          options = ["--password=" + pass, "--decrypt"];
        } else if (name === "Compress PDF")
          options = [
            "--object-streams=generate",
            "--recompress-flate",
            "--compression-level=9",
          ];
        const data = await qpdf(f, options, k);
        if (name === "Compress PDF" && data.length >= f.size) {
          note("No lossless reduction possible. Original retained.");
          return;
        }
        download(data, name.split(" ")[0].toLowerCase() + ".pdf");
        return;
      }
      if (["PDF to JPG", "Watermark PDF", "Compress PDF"].includes(name)) {
        const doc = await load(f),
          out = await PDFDocument.create(),
          items: Record<string, Uint8Array> = {};
        const pages = indices(k.get("pages") ? val("pages") : "", doc.numPages);
        for (const i of name === "PDF to JPG"
          ? pages
          : indices("", doc.numPages)) {
          if (k.signal.aborted) return;
          note("Processing page " + (i + 1));
          if (name === "PDF to JPG" && val("mode").startsWith("Embedded")) {
            await extract(doc, i + 1, items);
            continue;
          }
          const { c, w, h, factor } = await raster(
            doc,
            i + 1,
            name === "Compress PDF" ? 1.35 : 2,
          );
          if (name === "PDF to JPG")
            items["page-" + (i + 1) + ".jpg"] = await bytes(
              c,
              "image/jpeg",
              0.94,
            );
          else {
            if (name === "Watermark PDF" && pages.includes(i))
              await stamp(c, k, factor);
            await append(
              out,
              c,
              w,
              h,
              name === "Compress PDF" ? number("quality") / 100 : 0.96,
            );
          }
        }
        doc.cleanup();
        note("Processing complete.");
        if (name === "PDF to JPG") return batch(items, "photos");
        const data = await out.save();
        if (name === "Compress PDF" && data.length >= f.size) {
          note("This setting would increase size. Try lower quality.");
          return;
        }
        download(data, "output.pdf");
        return;
      }
      const doc = await PDFDocument.load(await f.arrayBuffer());
      const result: Record<string, Uint8Array> = {};
      if (name === "Split PDF") {
        const groups = val("ranges")
          ? val("ranges").split(",")
          : indices("", doc.getPageCount()).map((x) => String(x + 1));
        for (const [i, part] of groups.entries()) {
          if (!part.trim()) throw Error("Enter complete page ranges.");
          const dest = await PDFDocument.create();
          for (const p of await dest.copyPages(
            doc,
            indices(part, doc.getPageCount()),
          ))
            dest.addPage(p);
          result["part-" + (i + 1) + ".pdf"] = await dest.save();
        }
        return batch(result, "pages");
      }
      if (name === "Merge PDF" || name === "Organize PDF") {
        if (name === "Merge PDF" && files.length < 2)
          throw Error("Add another document.");
        const combined = await PDFDocument.create();
        for (const [i, file] of files.entries()) {
          const src = i
            ? await PDFDocument.load(await file.arrayBuffer())
            : doc;
          for (const p of await combined.copyPages(src, src.getPageIndices()))
            combined.addPage(p);
        }
        if (name === "Merge PDF")
          return download(await combined.save(), "merged.pdf");
        const dest = await PDFDocument.create();
        for (const i of indices(val("pages"), combined.getPageCount()))
          dest.addPage((await dest.copyPages(combined, [i]))[0]);
        return download(await dest.save(), "organized.pdf");
      }
      if (name === "Rotate PDF") {
        for (const [i, file] of files.entries()) {
          const src = i
            ? await PDFDocument.load(await file.arrayBuffer())
            : doc;
          for (const index of new Set(
            indices(val("pages"), src.getPageCount()),
          )) {
            const p = src.getPage(index);
            p.setRotation(
              degrees((p.getRotation().angle + number("angle")) % 360),
            );
          }
          result["rotated-" + (i + 1) + ".pdf"] = await src.save();
        }
        return batch(result, "rotated");
      }
      if (name === "Page numbers") {
        const font = await doc.embedFont(val("font") as StandardFonts),
          pos = val("pos"),
          size = number("size");
        let n = number("start");
        for (const i of indices(val("pages"), doc.getPageCount())) {
          const p = doc.getPage(i),
            text = String(n++),
            available = p.getWidth() - font.widthOfTextAtSize(text, size);
          p.drawText(text, {
            x: pos.includes("center")
              ? available / 2
              : pos.includes("right")
                ? available - 22
                : 22,
            y: pos.includes("Top") ? p.getHeight() - size - 18 : 18,
            size,
            font,
            color: rgb(0, 0, 0),
          });
        }
        download(await doc.save(), "numbered.pdf");
      }
    },
  );
}
