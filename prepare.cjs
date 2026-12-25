const fs = require("node:fs");
fs.rmSync("dist", { recursive: true, force: true });
fs.cpSync("public", "dist", { recursive: true });
const font = "node_modules/@fontsource-variable/manrope/";
fs.copyFileSync(font + "files/manrope-latin-wght-normal.woff2", "dist/font.woff2");
fs.copyFileSync(font + "LICENSE", "dist/font-license.txt");
fs.copyFileSync("node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "dist/worker.mjs");
