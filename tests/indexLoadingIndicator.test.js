const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const indexJs = fs.readFileSync(
  path.join(__dirname, "..", "miniprogram", "pages", "index", "index.js"),
  "utf8",
);

test("sync flow shows an obvious loading overlay and always hides it", () => {
  assert.match(indexJs, /wx\.showLoading\s*\(/);
  assert.match(indexJs, /title:\s*"炼化中\.\.\."/);
  assert.match(indexJs, /mask:\s*true/);
  assert.match(indexJs, /finally\s*{[\s\S]*wx\.hideLoading\s*\(/);
});
