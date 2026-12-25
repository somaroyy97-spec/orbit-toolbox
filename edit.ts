import { pairing } from "./pair";
import { Kit, input, choose, num, strip, info, surface } from "./workspace";
import { drag, Box } from "./image";
import { append, raster, load } from "./pages";
import {
  PDFDocument,
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFTextField,
} from "pdf-lib";

type Mark = {
  box: Box;
  path: number[][];
  kind: string;
  color: string;
  text: string;
  font: string;
  size: number;
  image?: ImageBitmap;
};
export function edit(name: string, k: Kit) {
  const redact = name === "Redact PDF",
    sign = name === "Sign PDF",
    crop = name === "Crop PDF";
  const { get, val, number, root } = k;
  let doc: any,
    current = 1,
    version = 0;
  const marks = new Map<number, Mark[]>();
  const controls = redact
    ? info(
        "Drag opaque rectangles over sensitive content. Export rebuilds every page from visible pixels only. Verify the downloaded copy.",
      )
    : crop
      ? info(
          "Drag a rectangle on each page or set margins for the entire file. Cropping hides content. Use Redact for permanent removal.",
        ) +
        strip(
          ...["Left", "Top", "Right", "Bottom"].map((x) =>
            num(x + " pt", x, 0),
          ),
        )
      : sign
        ? info(
            "Draw your signature directly on the page. This is a visual signature.",
          ) +
          '<a class="save" href="mailto:?subject=Signature%20request&body=Please%20sign%20the%20attached%20PDF%20using%20Sign%20PDF%20at%20https%3A%2F%2Forbit-toolbox-eight.vercel.app%2F%20and%20return%20a%20copy.">Draft signature request · attach the file in your email app</a>'
        : choose("Tool", "kind", [
            "Text",
            "Freehand",
            "Rectangle",
            "Ellipse",
            "Image",
          ]) +
          input("Text to place", "label") +
          input("Image to place", "picture", 'type=file accept="image/*"') +
          strip(
            choose("Typeface", "font", ["sans-serif", "serif", "monospace"]),
            num("Size in points", "size", 18, 2, 200),
            input("Ink", "ink", 'type=color value="#171717"'),
          ) +
          info(
            "Click to place text, draw a stroke, or drag a box for shapes and images. Each mark uses the settings at the time it is drawn.",
          );
  const add = k.form(
    ".pdf",
    false,
    controls +
      '<div class="row"><button id="prev">←</button><span id="page"></span><button id="next">→</button><button id="undo">Undo last</button></div><canvas hidden></canvas>' +
      info(
        crop
          ? "Page selections override margins."
          : "Export flattens the document, including forms and selectable text.",
      ),
    "Export PDF",
    async () => {
      if (!doc) throw Error("Load a document first.");
      if (!crop && ![...marks.values()].some((a) => a.length))
        throw Error("Add a mark first.");
      const file = selected as File;
      const out = crop
        ? await PDFDocument.load(await file.arrayBuffer())
        : await PDFDocument.create();
      for (let n = 1; n <= doc.numPages; n++) {
        if (k.signal.aborted) return;
        k.note("Page " + n + " of " + doc.numPages);
        if (crop) {
          const p = out.getPage(n - 1),
            { x, y, width: w, height: h } = p.getCropBox(),
            b = marks.get(n)?.at(-1)?.box;
          if (b && p.getRotation().angle % 360)
            throw Error(
              "For rotated pages use margins instead of drag selection.",
            );
          const l = b ? b.x * w : number("Left"),
            bottom = b ? (1 - b.y - b.h) * h : number("Bottom");
          const width = b ? b.w * w : w - l - number("Right"),
            height = b ? b.h * h : h - bottom - number("Top");
          if (width <= 0 || height <= 0)
            throw Error("Margins exceed page dimensions.");
          p.setCropBox(x + l, y + bottom, width, height);
        } else {
          const { c, w, h, factor } = await raster(doc, n, 2);
          overlay(c, n, factor);
          await append(out, c, w, h);
        }
      }
      const data = await out.save();
      pair?.ready(data);
      k.download(
        data,
        crop
          ? "cropped.pdf"
          : redact
            ? "redacted.pdf"
            : sign
              ? "signed.pdf"
              : "edited.pdf",
      );
      k.note("Exported. Check your copy before sharing.");
    },
    async (files) => {
      version++;
      doc?.cleanup();
      doc = undefined;
      marks.clear();
      current = 1;
      canvas.hidden = true;
      selected = files[0];
      pair?.setSource(selected);
      if (!selected) return;
      const v = version,
        loaded = await load(selected);
      if (v !== version) return;
      doc = loaded;
      await show(1);
    },
  );
  const pair = sign ? pairing(k, "sign", add) : undefined;
  let selected: File | undefined;
  const canvas = root.querySelector("canvas")!;
  let base: HTMLCanvasElement | undefined,
    ratio = 1;
  function overlay(c: HTMLCanvasElement, n: number, scale: number) {
    const g = c.getContext("2d")!;
    for (const m of marks.get(n) || []) {
      const x = m.box.x * c.width,
        y = m.box.y * c.height,
        w = m.box.w * c.width,
        h = m.box.h * c.height;
      g.save();
      g.lineWidth = Math.max(1, (scale * m.size) / 9);
      g.lineCap = "round";
      g.lineJoin = "round";
      g.strokeStyle = g.fillStyle = m.color;
      switch (m.kind) {
        case "Redact":
          g.fillStyle = "black";
          g.fillRect(
            Math.floor(x) - 1,
            Math.floor(y) - 1,
            Math.ceil(w) + 3,
            Math.ceil(h) + 3,
          );
          break;
        case "Text":
          g.font = m.size * scale + "px " + m.font;
          g.textBaseline = "top";
          g.fillText(m.text, x, y);
          break;
        case "Freehand":
          g.beginPath();
          m.path.forEach(([u, v]) => g.lineTo(u * c.width, v * c.height));
          g.stroke();
          break;
        case "Ellipse":
          g.beginPath();
          g.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
          g.stroke();
          break;
        case "Image":
          if (m.image) g.drawImage(m.image, x, y, w, h);
          break;
        default:
          g.strokeRect(x, y, w, h);
      }
      g.restore();
    }
  }
  function paint() {
    if (!base) return;
    canvas.getContext("2d")!.drawImage(base, 0, 0);
    overlay(canvas, current, ratio);
  }
  async function show(n: number) {
    if (!doc || n < 1 || n > doc.numPages) return;
    const v = ++version;
    const { c, factor } = await raster(doc, n, 1.5);
    if (v !== version) return;
    current = n;
    ratio = factor;
    base = c;
    canvas.width = c.width;
    canvas.height = c.height;
    canvas.hidden = false;
    get("page").textContent = n + " / " + doc.numPages;
    paint();
  }
  get("prev").onclick = () => show(current - 1).catch(k.fail);
  get("next").onclick = () => show(current + 1).catch(k.fail);
  get("undo").onclick = () => {
    marks.get(current)?.pop()?.image?.close();
    paint();
  };
  const tool = () =>
    sign ? "Freehand" : redact ? "Redact" : crop ? "Crop" : val("kind");
  drag(
    canvas,
    async (box, path) => {
      try {
        const n = current,
          kind = tool();
        if (!["Text", "Freehand"].includes(kind) && (box.w < 2 || box.h < 2))
          throw Error("Drag a larger area.");
        const mark: Mark = {
          kind,
          box: {
            x: box.x / canvas.width,
            y: box.y / canvas.height,
            w: box.w / canvas.width,
            h: box.h / canvas.height,
          },
          path: path.map(([x, y]) => [x / canvas.width, y / canvas.height]),
          size: get("size") ? number("size") : 16,
          color: get("ink") ? val("ink") : crop ? "#fb4318" : "#101e41",
          font: get("font") ? val("font") : "",
          text: get("label") ? val("label") : "",
        };
        if (kind === "Text" && !mark.text)
          throw Error("Type text before placing it.");
        if (kind === "Image") {
          const f = get("picture").files?.[0];
          if (!f) throw Error("Select an image first.");
          mark.image = await createImageBitmap(f);
        }
        if (crop || !marks.has(n)) marks.set(n, []);
        marks.get(n)!.push(mark);
        paint();
        k.note("");
      } catch (e) {
        k.fail(e);
      }
    },
    paint,
    () => tool() === "Freehand",
  );
  k.signal.addEventListener("abort", () => {
    doc?.cleanup();
    marks.forEach((a) => a.forEach((m) => m.image?.close()));
  });
}

export function forms(k: Kit) {
  let doc: PDFDocument | undefined;
  const { get, val, number } = k;
  const loadFields = () => {
    const target = get("existing");
    target.replaceChildren();
    doc
      ?.getForm()
      .getFields()
      .forEach((f, i) => {
        const label = document.createElement("label");
        label.textContent = f.getName();
        let control: HTMLInputElement | HTMLSelectElement =
          document.createElement("input");
        if (f instanceof PDFTextField) control.value = f.getText() || "";
        else if (f instanceof PDFCheckBox) {
          control.type = "checkbox";
          control.checked = f.isChecked();
        } else if (
          f instanceof PDFOptionList ||
          f instanceof PDFDropdown ||
          f instanceof PDFRadioGroup
        ) {
          const s = document.createElement("select");
          s.add(new Option("—", ""));
          const selected = f.getSelected();
          for (const o of f.getOptions())
            s.add(
              new Option(
                o,
                o,
                false,
                Array.isArray(selected) ? selected.includes(o) : selected === o,
              ),
            );
          control = s;
        } else return;
        control.disabled = f.isReadOnly();
        control.id = "field" + i;
        label.append(control);
        target.append(label);
      });
    k.note(target.childElementCount + " interactive fields detected.");
  };
  k.form(
    ".pdf",
    false,
    '<div class="fields" id="existing"></div>' +
      info(
        "Coordinates are in points from the lower left. Add fields one at a time. Existing AcroForm controls are detected automatically.",
      ) +
      strip(
        input("New field name", "label"),
        choose("Type", "type", [
          "Text",
          "Checkbox",
          "Dropdown",
          "List",
          "Radio buttons",
        ]),
      ) +
      input("Choices separated by commas", "choices") +
      strip(
        num("Page", "page", 1, 1),
        num("X", "x", 40),
        num("Y", "y", 40),
        num("Width", "w", 130, 5),
        num("Height", "h", 24, 5),
      ) +
      '<button id="add" class="subtle">Add field</button>',
    "Save fillable PDF",
    async () => {
      if (!doc) throw Error("Choose a valid PDF.");
      fill();
      k.download(await doc.save(), "form.pdf");
    },
    async (files) => {
      doc = undefined;
      get("existing").replaceChildren();
      if (files.length) {
        doc = await PDFDocument.load(await files[0].arrayBuffer());
        loadFields();
      }
    },
  );
  function fill() {
    doc
      ?.getForm()
      .getFields()
      .forEach((f, i) => {
        const c = get("field" + i);
        if (!c || c.disabled) return;
        if (f instanceof PDFCheckBox) c.checked ? f.check() : f.uncheck();
        else if (f instanceof PDFTextField) f.setText(c.value);
        else if (
          (f instanceof PDFDropdown ||
            f instanceof PDFOptionList ||
            f instanceof PDFRadioGroup) &&
          c.value
        )
          f.select(c.value);
      });
  }
  get("add").onclick = () => {
    try {
      if (!doc || !val("label"))
        throw Error("Choose a PDF and enter a field name.");
      fill();
      const form = doc.getForm(),
        key = val("label"),
        page = doc.getPage(number("page") - 1),
        type = val("type"),
        opts = {
          x: number("x"),
          y: number("y"),
          width: number("w"),
          height: number("h"),
        };
      const choices = val("choices")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
      if (
        opts.x + opts.width > page.getWidth() ||
        opts.y + opts.height > page.getHeight()
      )
        throw Error("Field extends beyond the page.");
      if (type === "Text") form.createTextField(key).addToPage(page, opts);
      else if (type === "Checkbox")
        form
          .createCheckBox(key)
          .addToPage(page, { ...opts, width: opts.height });
      else {
        if (choices.length < 2) throw Error("Enter two or more choices.");
        if (type === "Radio buttons") {
          if (opts.y + (opts.height + 5) * choices.length > page.getHeight())
            throw Error("Move the options lower on the page.");
          const field = form.createRadioGroup(key);
          choices.forEach((choice, i) => {
            const y = opts.y + (opts.height + 5) * i;
            field.addOptionToPage(choice, page, {
              ...opts,
              y,
              width: opts.height,
            });
            page.drawText(choice, {
              x: opts.x + opts.height + 6,
              y: y + 4,
              size: 11,
            });
          });
        } else {
          const field =
            type === "Dropdown"
              ? form.createDropdown(key)
              : form.createOptionList(key);
          field.addOptions(choices);
          field.addToPage(page, opts);
        }
      }
      loadFields();
      get("label").value = "";
    } catch (e) {
      k.fail(e);
    }
  };
}
