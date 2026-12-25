import { PDFDocument } from "pdf-lib";
import * as pdf from "pdfjs-dist";
import { surface, bytes } from "./workspace";
pdf.GlobalWorkerOptions.workerSrc = "./worker.mjs";
export async function load(f: File) {
  return pdf.getDocument({
    data: await f.arrayBuffer(),
    isEvalSupported: false,
  } as any).promise;
}
export async function raster(doc: any, n: number, scale = 1.5) {
  const p = await doc.getPage(n),
    vp = p.getViewport({ scale: 1 });
  const factor = Math.min(scale, Math.sqrt(16000000 / (vp.width * vp.height)));
  const viewport = p.getViewport({ scale: factor });
  const c = surface(viewport.width, viewport.height);
  await p.render({ canvas: c, canvasContext: c.getContext("2d"), viewport })
    .promise;
  return { c, w: vp.width, h: vp.height, factor };
}
export async function append(
  doc: PDFDocument,
  c: HTMLCanvasElement,
  w: number,
  h: number,
  quality?: number,
) {
  const image = quality
    ? await doc.embedJpg(await bytes(c, "image/jpeg", quality))
    : await doc.embedPng(await bytes(c));
  const page = doc.addPage([w, h]);
  page.drawImage(image, { x: 0, y: 0, width: w, height: h });
  return page;
}
export function indices(spec: string, count: number) {
  if (!spec) return Array.from({ length: count }, (_, i) => i);
  const result: number[] = [];
  for (const part of spec.split(",")) {
    const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!m) throw Error("Use page numbers or ranges, e.g. 1, 4-6.");
    const start = Number(m[1]),
      end = Number(m[2] || m[1]);
    if (Math.min(start, end) < 1 || Math.max(start, end) > count)
      throw Error("Choose pages from 1 to " + count + ".");
    if (result.length + Math.abs(end - start) > 5000)
      throw Error("Reduce the number of pages.");
    for (let i = start; ; i += start <= end ? 1 : -1) {
      result.push(i - 1);
      if (i === end) break;
    }
  }
  return result;
}
export async function extract(
  doc: any,
  n: number,
  items: Record<string, Uint8Array>,
) {
  const page = await doc.getPage(n),
    ops = await page.getOperatorList();
  for (const [i, op] of ops.fnArray.entries()) {
    let im;
    if (op === pdf.OPS.paintImageXObject) {
      const id = ops.argsArray[i][0];
      im = await new Promise<any>((resolve) =>
        (id.startsWith("g_") ? page.commonObjs : page.objs).get(id, resolve),
      );
    } else if (op === pdf.OPS.paintInlineImageXObject) im = ops.argsArray[i][0];
    else continue;
    if (!im) continue;
    const c = surface(im.width, im.height),
      g = c.getContext("2d")!;
    if (im.bitmap) g.drawImage(im.bitmap, 0, 0);
    else if (im.data) {
      const img = g.createImageData(c.width, c.height),
        a = img.data,
        d = im.data;
      if (d.length === a.length) a.set(d);
      else if (d.length === 3 * c.width * c.height)
        for (let j = 0; j < a.length / 4; j++) {
          a[j * 4] = d[j * 3];
          a[j * 4 + 1] = d[j * 3 + 1];
          a[j * 4 + 2] = d[j * 3 + 2];
          a[j * 4 + 3] = 255;
        }
      else continue;
      g.putImageData(img, 0, 0);
    } else continue;
    items["page-" + n + "-image-" + i + ".jpg"] = await bytes(
      c,
      "image/jpeg",
      0.94,
    );
  }
}
