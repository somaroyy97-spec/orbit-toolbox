// The message queue processes one image at a time to cap decoded memory.
self.onmessage = async ({
  data: { file, quality },
}: MessageEvent<{ file: File; quality: number }>) => {
  let image: ImageBitmap | undefined;
  try {
    image = await createImageBitmap(file);
    const { width, height } = image;
    if (width * height > 24000000 || Math.max(width, height) > 16000)
      throw Error("Reduce dimensions to 24 megapixels or less.");
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw Error("Canvas unavailable.");
    ctx.drawImage(image, 0, 0);
    const output = await canvas.convertToBlob({ type: "image/webp", quality });
    if (output.type !== "image/webp")
      throw Error("This browser cannot export WebP. Choose JPEG.");
    self.postMessage({ output });
  } catch (e) {
    self.postMessage({
      error: e instanceof Error ? e.message : "Invalid photo.",
    });
  } finally {
    image?.close();
  }
};
