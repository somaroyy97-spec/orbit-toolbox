import { PDFDocument, degrees, StandardFonts, rgb } from "pdf-lib";
type Job = {
  file: File;
  rotate: boolean;
  mark: string;
  format: string;
  width: number;
  quality: number;
  numbered: boolean;
};
self.onmessage = async ({ data: j }: MessageEvent<Job>) => {
  try {
    const { file, rotate, mark, quality, format, width, numbered } = j;
    const base = file.name.replace(/\.[^.]+$/, "");
    if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
      const pdf = await PDFDocument.load(await file.arrayBuffer());
      const font =
        mark || numbered ? await pdf.embedFont(StandardFonts.Helvetica) : null;
      for (const [index, p] of pdf.getPages().entries()) {
        if (rotate) p.setRotation(degrees((p.getRotation().angle + 90) % 360));
        if (font) {
          const { width: w, height: h } = p.getSize();
          const label = [mark, numbered ? String(index + 1) : ""]
            .filter(Boolean)
            .join("  ");
          const size = Math.min(
            14,
            (w * 0.85) / Math.max(1, font.widthOfTextAtSize(label, 1)),
            h / 10,
          );
          p.drawText(label, {
            font,
            size,
            x: w * 0.06,
            y: h * 0.04,
            color: rgb(0.22, 0.22, 0.22),
            opacity: 0.78,
          });
        }
      }
      self.postMessage(
        new File([new Uint8Array(await pdf.save())], base + "-orbit.pdf", {
          type: "application/pdf",
        }),
      );
    } else {
      const image = await createImageBitmap(file);
      try {
        const scale = width ? Math.min(1, width / image.width) : 1;
        const w = Math.max(1, Math.round(image.width * scale)),
          h = Math.max(1, Math.round(image.height * scale));
        if (w * h > 24000000 || Math.max(w, h) > 16000)
          throw Error("Choose a smaller target size.");
        const canvas = new OffscreenCanvas(rotate ? h : w, rotate ? w : h);
        const ctx = canvas.getContext("2d")!;
        if (format === "jpeg") {
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.save();
        if (rotate) {
          ctx.translate(h, 0);
          ctx.rotate(Math.PI / 2);
        }
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(image, 0, 0, w, h);
        ctx.restore();
        if (mark) {
          const size = Math.max(10, Math.round(canvas.width * 0.043));
          ctx.font = "bold " + size + "px sans-serif";
          ctx.textAlign = "right";
          ctx.shadowColor = "black";
          ctx.shadowBlur = 4;
          ctx.fillStyle = "#fff";
          ctx.fillText(
            mark,
            canvas.width * 0.95,
            canvas.height * 0.92,
            canvas.width * 0.9,
          );
        }
        const type = "image/" + format,
          blob = await canvas.convertToBlob({ type, quality });
        if (blob.type !== type) throw Error("Selected format unsupported.");
        self.postMessage(
          new File(
            [blob],
            base + "-orbit." + (format === "jpeg" ? "jpg" : format),
            { type },
          ),
        );
      } finally {
        image.close();
      }
    }
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : "Unable to convert this file.",
    });
  }
};
