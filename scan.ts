// Find a lighter page against a dark table. Leave ambiguous scans untouched.
export function pageBounds(image: ImageBitmap) {
  const ratio = Math.min(1, 420 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas"),
    w = (canvas.width = Math.round(image.width * ratio)),
    h = (canvas.height = Math.round(image.height * ratio));
  if (Math.min(w, h) < 70) return;
  const g = canvas.getContext("2d")!;
  g.drawImage(image, 0, 0, w, h);
  const pixels = g.getImageData(0, 0, w, h).data;
  const light = (x: number, y: number) => {
    const i = 4 * (y * w + x);
    return (pixels[i] * 3 + pixels[i + 1] * 6 + pixels[i + 2]) / 10;
  };
  const edge: number[] = [],
    center: number[] = [];
  for (let y = 0; y < h; y += 3)
    for (let x = 0; x < w; x += 3) {
      if (x < 5 || x > w - 6 || y < 5 || y > h - 6) edge.push(light(x, y));
      else if (x > w * 0.25 && x < w * 0.75 && y > h * 0.25 && y < h * 0.75)
        center.push(light(x, y));
    }
  const median = (v: number[]) =>
    v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const bg = median(edge),
    paper = median(center);
  if (paper < 125 || paper - bg < 48) return;
  const rows = new Uint16Array(h),
    cols = new Uint16Array(w);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (light(x, y) > (paper + bg) * 0.5) {
        rows[y]++;
        cols[x]++;
      }
  const left = cols.findIndex((v) => v > h * 0.18),
    top = rows.findIndex((v) => v > w * 0.18);
  const right = w - cols.reverse().findIndex((v) => v > h * 0.18),
    bottom = h - rows.reverse().findIndex((v) => v > w * 0.18);
  if (
    left < 2 ||
    top < 2 ||
    right > w - 2 ||
    bottom > h - 2 ||
    right - left < w * 0.35 ||
    bottom - top < h * 0.35
  )
    return;
  const x = Math.max(0, left - 4),
    y = Math.max(0, top - 4);
  return {
    x: x / ratio,
    y: y / ratio,
    width: (Math.min(w, right + 4) - x) / ratio,
    height: (Math.min(h, bottom + 4) - y) / ratio,
  };
}
