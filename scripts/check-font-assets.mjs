// Verify the actual files used by Vite without installing the font conversion toolchain.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = fileURLToPath(new URL("../src/assets/fonts/", import.meta.url));
const read = (file) => readFileSync(join(dir, file));
const parse = (file) => JSON.parse(read(file).toString("utf8"));
const digest = (file) => createHash("sha256").update(read(file)).digest("hex");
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
  if (/\.(?:[ot]tf|[ot]tc|woff2?|eot)$/i.test(file)) {
    assert(checked.has(file), "Unlisted font. Verify redistribution terms before including " + file);
  }
}
console.log(`Verified ${originals.fonts.length + coverage.fonts.length} OFL faces, licenses and Unicode coverage data.`);
