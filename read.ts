import { Kit, choose, input, info, textArea } from "./workspace";
import { PDFDocument } from "pdf-lib";
import { load, append, raster } from "./pages";
type Line = {
  text: string;
  columns: string[];
  size: number;
  x: number;
  y: number;
  end: number;
};
async function lines(doc: any, n: number) {
  const page = await doc.getPage(n),
    data = await page.getTextContent();
  const rows: { y: number; items: any[] }[] = [];
  for (const item of data.items) {
    if (!item.str?.trim()) continue;
    const y = item.transform[5];
    let row = rows.find((r) => Math.abs(r.y - y) < 3);
    if (!row) {
      row = { y, items: [] };
      rows.push(row);
    }
    row.items.push(item);
  }
  return rows
    .sort((a, b) => b.y - a.y)
    .map(({ items, y }) => {
      const columns: string[] = [];
      let end = -Infinity,
        size = 0;
      for (const x of items.sort((a, b) => a.transform[4] - b.transform[4])) {
        size = Math.max(size, x.height);
        if (x.transform[4] - end > Math.max(10, x.height))
          columns.push(x.str.trim());
        else columns[columns.length - 1] += " " + x.str.trim();
        end = x.transform[4] + x.width;
      }
      return {
        columns,
        text: columns.join("  "),
        size,
        x: items[0].transform[4],
        y,
        end,
      };
    });
}
function summarize(text: string) {
  const sentences = text.match(/[^.!?।\n]+[.!?।]?/gu) || [];
  const tokens = (s: string) =>
    s.toLowerCase().match(/[\p{L}\p{M}]{4,}/gu) || [];
  const freq = new Map<string, number>();
  for (const t of tokens(text)) freq.set(t, (freq.get(t) || 0) + 1);
  return sentences
    .map((s, i) => {
      const ts = tokens(s);
      return {
        s,
        i,
        score:
          ts.reduce((n, t) => n + freq.get(t)!, 0) / Math.sqrt(ts.length + 1),
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .sort((a, b) => a.i - b.i)
    .map((x) => "• " + x.s.trim())
    .join("\n");
}
export function read(name: string, k: Kit) {
  const summary = name === "AI Summarizer",
    translate = name === "Translate PDF";
  const settings = summary
    ? '<span id="optional" hidden></span>' +
      textArea("Or paste an article", "article") +
      info(
        "Uses the browser’s on-device Summarizer when available. Otherwise ranks sentences by word frequency.",
      )
    : translate
      ? input("Source language code", "from", "value=en") +
        input("Target language code", "to", "value=hi") +
        choose("Export", "format", [
          "PDF · simple horizontal pages",
          "Plain text",
        ]) +
        info(
          "Requires the browser Translator API and a supported language pair. PDF mode overlays translated lines on white rectangles. For complex layouts or rotated text, select plain text. Language models may download on first use.",
        )
      : info(
          "For selectable text. Tables and headings are inferred from spacing. Complex layouts may need editing. Use OCR first for scans.",
        );
  k.form(
    ".pdf",
    false,
    settings,
    summary ? "Summarize" : translate ? "Translate text" : "Convert",
    async ([file]) => {
      const pages: Line[][] = [],
        links: string[][] = [];
      let engine: any;
      if (translate) {
        const api = (window as any).Translator;
        const opts = {
          sourceLanguage: k.val("from"),
          targetLanguage: k.val("to"),
        };
        const deadline = async <T>(promise: Promise<T>, ms: number) => {
          let timer = 0;
          try {
            return await Promise.race([
              promise,
              new Promise<never>((_, reject) => {
                timer = window.setTimeout(
                  () =>
                    reject(
                      Error(
                        "Language service timed out. Try another language pair or browser.",
                      ),
                    ),
                  ms,
                );
              }),
            ]);
          } finally {
            clearTimeout(timer);
          }
        };
        if (
          !api ||
          (await deadline(api.availability(opts), 8000)) === "unavailable"
        )
          throw Error(
            "Translator unavailable. Use a browser with built-in Translator support.",
          );
        k.note("Loading translation model…");
        const timeout = AbortSignal.timeout(60000);
        engine = await deadline(
          api.create({ ...opts, signal: AbortSignal.any([timeout, k.signal]) }),
          60000,
        );
        k.signal.addEventListener("abort", () => engine.destroy(), {
          once: true,
        });
      }
      if (file) {
        const doc = await load(file);
        for (let n = 1; n <= doc.numPages; n++) {
          if (k.signal.aborted) return;
          pages.push(await lines(doc, n));
          if (name === "PDF to Markdown") {
            const anns = await (await doc.getPage(n)).getAnnotations();
            links.push(
              anns
                .filter((a: any) => /^https?:/.test(a.url))
                .map((a: any) => "<" + a.url + ">"),
            );
          }
        }
        doc.cleanup();
      }
      const text = file
        ? pages.map((p) => p.map((r) => r.text).join("\n")).join("\n\n")
        : k.val("article");
      if (!text.trim())
        throw Error("No readable text. Try OCR or paste an article.");
      if (summary) {
        let result = "";
        try {
          const api = (window as any).Summarizer;
          if (api && (await api.availability()) !== "unavailable") {
            engine = await api.create();
            result = await engine.summarize(text);
            engine.destroy();
            if (/model not available|placeholder/i.test(result)) result = "";
          }
        } catch {
          result = "";
        }
        k.note(
          result
            ? "On-device AI summary"
            : "Local sentence ranking · AI model unavailable",
        );
        result ||= summarize(text);
        k.output().textContent = result;
        k.download(result, "summary.txt");
      } else if (translate) {
        try {
          const translated: string[] = [];
          const overlay = k.val("format").startsWith("PDF");
          const source = overlay ? await load(file) : undefined;
          const result = await PDFDocument.create();
          for (const [i, rows] of pages.entries()) {
            k.note("Translating page " + (i + 1) + " / " + pages.length);
            const page = source ? await raster(source, i + 1, 2) : null;
            for (const line of rows) {
              if (k.signal.aborted) return;
              const output = await engine.translate(line.text, {
                signal: AbortSignal.any([k.signal, AbortSignal.timeout(30000)]),
              });
              if (
                !output ||
                /model not available|placeholder|translation unavailable/i.test(
                  output,
                )
              )
                throw Error(
                  "No working language model for this pair on this device.",
                );
              translated.push(output);
              if (page) {
                const g = page.c.getContext("2d")!,
                  size = line.size;
                g.save();
                g.scale(page.factor, page.factor);
                const y = page.h - line.y;
                g.fillStyle = "white";
                g.fillRect(
                  line.x - 1,
                  y - size,
                  line.end - line.x + 3,
                  size * 1.24,
                );
                g.fillStyle = "#151515";
                g.font = size + "px sans-serif";
                g.fillText(
                  output,
                  line.x,
                  y,
                  Math.max(2, page.w - line.x - 10),
                );
                g.restore();
              }
            }
            if (page) await append(result, page.c, page.w, page.h, 0.95);
          }
          source?.cleanup();
          k.output().textContent = translated.join("\n");
          if (overlay) k.download(await result.save(), "translated.pdf");
          else k.download(translated.join("\n"), "translation.txt");
          k.note("Review the translation before sharing.");
        } finally {
          engine.destroy();
        }
      } else if (name === "PDF to Word") {
        const { Document, Packer, Paragraph, PageBreak } = await import("docx");
        const children = pages.flatMap((page, i) => [
          ...(i ? [new Paragraph({ children: [new PageBreak()] })] : []),
          ...page.map((r) => new Paragraph(r.text)),
        ]);
        k.download(
          await Packer.toBlob(new Document({ sections: [{ children }] })),
          "document.docx",
        );
      } else if (name === "PDF to Excel") {
        const { Workbook } = (await import("exceljs")).default;
        const book = new Workbook();
        pages.forEach((page, i) => {
          const sheet = book.addWorksheet("Page " + (i + 1));
          for (const r of page) sheet.addRow(r.columns);
          sheet.columns.forEach((c) => (c.width = 26));
        });
        k.download(
          new Uint8Array(await book.xlsx.writeBuffer()),
          "tables.xlsx",
        );
      } else if (name === "PDF to PowerPoint") {
        const { default: Pptx } = await import("pptxgenjs");
        const ppt = new Pptx();
        ppt.layout = "LAYOUT_WIDE";
        for (const p of pages)
          ppt
            .addSlide()
            .addText(p.map((x) => x.text).join("\n"), {
              x: 0.5,
              y: 0.4,
              w: 12.3,
              h: 6.7,
              fit: "shrink",
              fontSize: 20,
              valign: "top",
            });
        k.download(
          new Uint8Array(
            (await ppt.write({ outputType: "arraybuffer" })) as ArrayBuffer,
          ),
          "slides.pptx",
        );
      } else {
        const md = pages
          .map((p, i) => {
            const sizes = p.map((r) => r.size).sort((a, b) => a - b),
              median = sizes[Math.floor(sizes.length / 2)];
            return (
              "## Page " +
              (i + 1) +
              "\n\n" +
              p
                .map((r, j) =>
                  r.columns.length > 1
                    ? "| " +
                      r.columns.join(" | ") +
                      " |" +
                      (p[j - 1]?.columns.length === r.columns.length
                        ? ""
                        : "\n|" + r.columns.map(() => " --- |").join(""))
                    : (r.size > median * 1.2 ? "### " : "") +
                      r.text.replace(/^[•●]/, "-"),
                )
                .join("\n") +
              "\n\n" +
              links[i].join("\n")
            );
          })
          .join("\n\n");
        k.download(md, "document.md");
      }
    },
  );
}
