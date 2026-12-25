const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const vm = require("node:vm");
function load(file) {
  const code = buildSync({
    entryPoints: [file],
    write: false,
    bundle: true,
    format: "cjs",
    platform: "node",
    packages: "external",
  }).outputFiles[0].text;
  const mod = { exports: {} };
  vm.runInNewContext(code, { module: mod, require });
  return mod.exports;
}
const { solve } = load("calculate.ts");
for (const [expr, expected] of [
  ["1+2*3", 7],
  ["(10-2)/4", 2],
  ["-2^2", -4],
  ["sin(30)", 0.5],
  ["5!", 120],
  ["log(100)", 2],
  ["2^3^2", 512],
  ["sqrt(9)", 3],
  ["250*20%", 50],
])
  assert.equal(solve(expr, true), expected);
for (const invalid of [
  "1/0",
  "sqrt(-1)",
  "171!",
  "tan(90)",
  "(5",
  "document.cookie",
])
  assert.throws(() => solve(invalid, true));
const { extra } = load("catalog.ts");
assert.deepEqual(
  [6, 7, 8, 9, 10].map((id) => extra.filter((tool) => tool[1] === id).length),
  [31, 13, 3, 4, 4],
);
assert.equal(new Set(extra.map((t) => t[0])).size, 55);
console.log("Calculator and catalog checks passed");
