// Verify the actual files used by Vite without installing the font conversion toolchain.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = fileURLToPath(new URL("../src/assets/fonts/", import.meta.url));
const read = (file) => readFileSync(join(dir, file));
const parse = (file) => JSON.parse(read(file).toString("utf8"));
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const digest = (file) => sha256(read(file));
const fontFile = /\.(?:[ot]tf|[ot]tc|woff2?|eot)$/i;
const originals = parse("manifest.json");
const coverage = parse("coverage-manifest.json");
const credits = parse("credits.json");
const checked = new Set();

function verify(file, sha) {
  assert.equal(digest(file), sha, "Unexpected font or license content: " + file);
  checked.add(file);
}

for (const item of [...originals.fonts, ...coverage.fonts]) {
  verify(item.output_file, item.output_sha256);
  verify(item.license_file, item.license_sha256);
  assert.match(read(item.license_file).toString("utf8"), /SIL OPEN FONT LICENSE Version 1\.1/i);
}
for (const license of originals.additional_licenses) verify(license.file, license.sha256);
verify("ranges.json", coverage.ranges_sha256);
assert.equal(coverage.summary.unified_ideographs, coverage.summary.unified_total);
const ranges = parse("ranges.json");
const licensed = new Set(credits.flatMap((entry) => entry.ids));
assert.deepEqual(licensed, new Set([...Object.keys(ranges), "katex"]));
for (const { credit, licenses } of credits) {
  assert(credit && licenses.length > 0 && licenses.every((file) => checked.has(file)), "Missing or unaudited font credit");
}
for (const item of coverage.fonts) {
  assert(credits.some(({ ids, licenses }) => ids.includes(item.id) && licenses.includes(item.license_file)),
    "Wrong license for " + item.id);
  assert(credits.some(({ ids, credit, licenses }) => ids.includes(item.id) &&
    (credit.includes(item.copyright) || licenses.some((file) => read(file).toString("utf8").includes(item.copyright)))),
    "Missing copyright for " + item.id);
}
for (const [key, unicodeRange] of Object.entries(ranges)) {
  assert(/^U\+[A-F\d]+(?:-[A-F\d]+)?(?:,U\+[A-F\d]+(?:-[A-F\d]+)?)*$/.test(unicodeRange), "Invalid coverage data: " + key);
}
for (const name of readdirSync(dir, { recursive: true })) {
  const file = name.replaceAll("\\", "/");
  if (fontFile.test(file)) {
    assert(checked.has(file), "Unlisted font. Verify redistribution terms before including " + file);
  }
}
console.log(`Verified ${originals.fonts.length + coverage.fonts.length} OFL faces, licenses and Unicode coverage data.`);

if (process.argv.includes("--dist")) {
  const dist = fileURLToPath(new URL("../dist/", import.meta.url));
  const katex = fileURLToPath(new URL("../node_modules/katex/dist/fonts/", import.meta.url));
  const approved = new Set([...originals.fonts, ...coverage.fonts].map((face) => face.output_sha256));
  // Recheck the OFL metadata and reserved font names before accepting new KaTeX files.
  const katexSet = createHash("sha256");
  for (const name of readdirSync(katex).filter((file) => fontFile.test(file)).sort()) {
    const hash = sha256(readFileSync(join(katex, name)));
    katexSet.update(name + "\0" + hash + "\n");
    approved.add(hash);
  }
  assert.equal(katexSet.digest("hex"), "05901ecd6deb1d5b52ad4844821c086769c8bcb63c8d5d0045d64e3f3fe18eac",
    "KaTeX 0.19.1 font set changed. Recheck its licenses and credits.");
  const shipped = new Set();
  function checkShipped(bytes, file) {
    const hash = sha256(bytes);
    assert(approved.has(hash), "Unverified font in build output: " + file);
    shipped.add(hash);
  }
  for (const file of readdirSync(dist, { recursive: true })) {
    const path = join(dist, file);
    if (fontFile.test(file)) checkShipped(readFileSync(path), file);
    if (!/\.(?:html|css|js)$/i.test(file)) continue;
    // Vite inlines small fonts in CSS and KaTeX export assets in JavaScript.
    const data = /data:(?:font\/[\w.+-]+|application\/(?:x-)?font[\w.+-]*);base64,([a-z0-9+/]+=*)/gi;
    for (const match of readFileSync(path, "utf8").matchAll(data)) checkShipped(Buffer.from(match[1], "base64"), file);
  }
  assert.deepEqual(shipped, approved, "A font is missing from the compiled application.");
  const notices = credits.map(({ credit, licenses }) =>
    [credit, ...licenses.map((name) => read(name).toString("utf8"))].join("\n\n")).join("\n\n");
  writeFileSync(join(dist, "FONT-LICENSES.txt"), notices, "utf8");
  console.log(`Verified ${shipped.size} font binaries in dist, including inline data. Wrote FONT-LICENSES.txt.`);
}
