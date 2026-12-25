import { surface } from "./workspace";
import type { Box } from "./image";
export async function detect(kind: "face" | "portrait", source: ImageBitmap) {
  const face = kind === "face",
    global = face ? "FaceDetection" : "SelfieSegmentation";
  const src = face ? "face_detection" : "selfie_segmentation";
  if (!(window as any)[global])
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/" + src + ".js";
      script.onload = () => resolve();
      script.onerror = () =>
        reject(
          Error("Unable to load the vision model. Try the manual controls."),
        );
      document.head.append(script);
    });
  const model = new (window as any)[global]({
    locateFile: (file: string) => location.origin + "/" + file,
  });
  const scale = Math.min(1, 960 / Math.max(source.width, source.height));
  const preview = surface(source.width * scale, source.height * scale);
  preview
    .getContext("2d")!
    .drawImage(source, 0, 0, preview.width, preview.height);
  const boxes: Box[] = [],
    mask = surface(preview.width, preview.height);
  model.setOptions(
    face
      ? { model: "short", minDetectionConfidence: 0.45 }
      : { modelSelection: 0 },
  );
  model.onResults((res: any) => {
    if (face) {
      for (const d of res.detections || []) {
        const { xCenter, yCenter, width, height } = d.boundingBox;
        boxes.push({
          x: (xCenter - width * 0.68) * source.width,
          y: (yCenter - height * 0.78) * source.height,
          w: width * 1.36 * source.width,
          h: height * 1.5 * source.height,
        });
      }
    } else
      mask
        .getContext("2d")!
        .drawImage(res.segmentationMask, 0, 0, mask.width, mask.height);
  });
  let timer = 0;
  try {
    await Promise.race([
      model.send({ image: preview }),
      new Promise((_, reject) => {
        timer = window.setTimeout(
          () => reject(Error("Model timed out. Use manual mode.")),
          25000,
        );
      }),
    ]);
    return { boxes, mask };
  } finally {
    clearTimeout(timer);
    void model.close();
  }
}
