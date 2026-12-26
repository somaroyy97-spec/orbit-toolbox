import { Kit, info, choose } from "./workspace";
import { WorkerBrowserConverter } from "@matbee/libreoffice-converter/browser";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { unzipSync, strFromU8 } from "fflate";
async function lightweight(f: File, name: string) {
  const data = await f.arrayBuffer();
  let pages: string[][] = [];
  if (name === "Word to PDF") {
    const mammoth = (await import("mammoth")).default;
    pages = [
      (await mammoth.extractRawText({ arrayBuffer: data })).value.split("\n"),
    ];
  } else if (name === "Excel to PDF") {
    const { Workbook } = (await import("exceljs")).default;
    const book = new Workbook();
    await book.xlsx.load(data);
    pages = book.worksheets.map((sheet) => {
      const lines = [sheet.name];
      sheet.eachRow((row) => {
        const entries: string[] = [];
        row.eachCell({ includeEmpty: true }, (cell) => entries.push(cell.text));
        lines.push(entries.join("   |   "));
      });
      return lines;
    });
  } else {
    const files = unzipSync(new Uint8Array(data), {
      filter: (x) => /^ppt\/slides\/slide\d+\.xml$/.test(x.name),
    });
    pages = Object.keys(files)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((path) => {
        const xml = new DOMParser().parseFromString(
          strFromU8(files[path]),
          "application/xml",
        );
        return Array.from(
          xml.getElementsByTagNameNS("*", "t"),
          (n) => n.textContent || "",
        );
      });
  }
  if (!pages.flat().join("").trim())
    throw Error("No text found. Use the full converter.");
  const doc = await PDFDocument.create(),
    font = await doc.embedFont(StandardFonts.Helvetica);
  for (const lines of pages) {
    const [w, h] = name.startsWith("Word") ? [595, 842] : [842, 595];
    let page = doc.addPage([w, h]),
      y = h - 42;
    for (const line of lines) {
      for (const text of line.replace(/\t/g, "    ").match(/.{1,80}/g) || [
        "",
      ]) {
        if (y < 34) {
          page = doc.addPage([w, h]);
          y = h - 42;
        }
        page.drawText(text, {
          font,
          x: 34,
          y,
          size: Math.min(
            12,
            (w - 68) / Math.max(1, font.widthOfTextAtSize(text, 1)),
          ),
        });
        y -= 17;
      }
    }
  }
  return doc.save();
}
export function office(name: string, k: Kit) {
  const accept = name.startsWith("Word")
    ? ".doc,.docx"
    : name.startsWith("Excel")
      ? ".xls,.xlsx"
      : ".ppt,.pptx";
  k.form(
    accept,
    false,
    choose("Conversion mode", "engine", [
      "Text only · modern formats",
      "Full layout · LibreOffice",
    ]) +
      info(
        "Text mode extracts Latin text. For older file types or layout, choose LibreOffice. It downloads 78 MB on demand, can take several minutes and requires sufficient memory. Fonts and spacing can change.",
      ),
    "Convert to PDF",
    async ([f]) => {
      if (k.val("engine").startsWith("Text")) {
        if (!/\.(docx|pptx|xlsx)$/i.test(f.name))
          throw Error("Older Office files require full layout mode.");
        return k.download(await lightweight(f, name), "document.pdf");
      }
      if (!crossOriginIsolated)
        throw Error(
          "Full conversion needs browser isolation. Try the hosted app in a new tab or use text mode.",
        );
      k.note("Loading the local conversion engine…");
      const urls: string[] = [];
      async function load(path: string, type: string) {
        const response = await fetch("/" + path + ".bin", {
          signal: AbortSignal.any([k.signal, AbortSignal.timeout(120000)]),
        });
        if (!response.ok || !response.body)
          throw Error("Engine download failed. Check your connection.");
        const blob = await new Response(
          response.body.pipeThrough(new DecompressionStream("gzip")),
          { headers: { "Content-Type": type } },
        ).blob();
        const url = URL.createObjectURL(blob);
        urls.push(url);
        return url;
      }
      let converter: WorkerBrowserConverter | undefined;
      let timeout = 0;
      // End the dedicated worker directly. The library's graceful shutdown can stall after a successful export.
      function release() {
        (
          converter as unknown as { worker?: Worker } | undefined
        )?.worker?.terminate();
      }

      try {
        const [sofficeWasm, sofficeData] = await Promise.all([
          load("soffice.wasm", "application/wasm"),
          load("soffice.data", "application/octet-stream"),
        ]);
        converter = new WorkerBrowserConverter({
          sofficeWasm,
          sofficeData,
          sofficeJs: location.origin + "/soffice.js",
          sofficeWorkerJs: location.origin + "/soffice.worker.js",
          browserWorkerJs: location.origin + "/office-worker.js",
        });
        const engine = converter;
        const work = async () => {
          await engine.initialize();
          k.note(
            "Rendering pages locally. The first conversion can take several minutes…",
          );
          return engine.convert(
            new Uint8Array(await f.arrayBuffer()),
            { outputFormat: "pdf" },
            f.name,
          );
        };
        const result = await Promise.race([
          work(),
          new Promise<never>((_, reject) => {
            timeout = window.setTimeout(
              () =>
                reject(
                  Error(
                    "Full conversion timed out. Try text mode or a smaller document.",
                  ),
                ),
              240000,
            );
            k.signal.addEventListener(
              "abort",
              () => reject(Error("Cancelled")),
              { once: true },
            );
          }),
        ]);
        k.download(new Uint8Array(result.data), "document.pdf");
        k.note("Conversion complete. Review the layout before sharing.");
      } finally {
        release();
        clearTimeout(timeout);
        urls.forEach((u) => URL.revokeObjectURL(u));
      }
    },
  );
}
