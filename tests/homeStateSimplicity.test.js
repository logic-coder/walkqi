const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const indexJs = fs.readFileSync(
  path.join(__dirname, "..", "miniprogram", "pages", "index", "index.js"),
  "utf8",
);

test("home page state avoids stale fields that are no longer rendered", () => {
  for (const staleField of [
    "profileLoaded",
    "techniqueCompleted",
    "activeRareTechniqueName",
    "rareBonusText",
    "fragmentsText",
    "smallCycleProgressText",
    "encounterText",
  ]) {
    assert.doesNotMatch(indexJs, new RegExp(`\\b${staleField}\\b`));
  }
  assert.doesNotMatch(indexJs, /todayCultivated:\s*Boolean/);
});
