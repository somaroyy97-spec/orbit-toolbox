const fs = require("node:fs");
fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("public", "dist", { recursive: true });
const font = "node_modules/@fontsource-variable/manrope/";
fs.copyFileSync(
  font + "files/manrope-latin-wght-normal.woff2",
  "dist/font.woff2",
);
fs.copyFileSync(font + "LICENSE", "dist/font-license.txt");
fs.copyFileSync(
  "node_modules/pdfjs-dist/build/pdf.worker.min.mjs",
  "dist/worker.mjs",
);
const copy = (from, to) =>
  fs.copyFileSync("node_modules/" + from, "dist/" + to);
for (const name of ["qpdf.wasm", "qpdf.js", "LICENSE"])
  copy(
    "@jspawn/qpdf-wasm/" + name,
    name === "LICENSE" ? "qpdf-license.txt" : name,
  );
copy("tesseract.js/dist/worker.min.js", "ocr-worker.js");
copy(
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "tesseract-core-lstm.wasm.js",
);
copy(
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
  "eng.traineddata.gz",
);
const office = "@matbee/libreoffice-converter/";
copy(office + "dist/browser.worker.global.js", "office-worker.js");
for (const f of ["soffice.js", "soffice.worker.js"])
  copy(office + "wasm/" + f, f);
for (const f of ["soffice.wasm", "soffice.data"]) {
  const data = fs.readFileSync("node_modules/" + office + "wasm/" + f);
  fs.writeFileSync(
    "dist/" + f + ".bin",
    require("node:zlib").gzipSync(data, { level: 4 }),
  );
}
for (const ext of ["js", "wasm"])
  copy("@ffmpeg/core/dist/esm/ffmpeg-core." + ext, "media-core." + ext);
require("esbuild").buildSync({
  entryPoints: ["node_modules/@ffmpeg/ffmpeg/dist/esm/worker.js"],
  outfile: "dist/media-worker.js",
  bundle: true,
  format: "esm",
  minify: true,
});
for (const dir of ["face_detection", "selfie_segmentation"]) {
  for (const file of fs.readdirSync("node_modules/@mediapipe/" + dir)) {
    if (file.startsWith(dir)) copy("@mediapipe/" + dir + "/" + file, file);
  }
}
require("esbuild").buildSync({
  entryPoints: ["public/style.css"],
  outfile: "dist/style.css",
  minify: true,
});
