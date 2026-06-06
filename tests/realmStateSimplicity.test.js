const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

const realmJs = read("miniprogram", "pages", "realm", "realm.js");
const realmWxml = read("miniprogram", "pages", "realm", "realm.wxml");

test("realm page state only keeps fields used by the grouped layout", () => {
  assert.doesNotMatch(realmJs, /realmViews/);
  assert.doesNotMatch(realmJs, /normalTechniques:\s*NORMAL_TECHNIQUES/);
  assert.doesNotMatch(realmJs, /rareTechniques:\s*RARE_TECHNIQUES/);
  assert.doesNotMatch(realmJs, /realms:\s*REALMS/);
  assert.doesNotMatch(realmJs, /ariaSelected/);
  assert.match(realmJs, /titleTotalCount:\s*TITLES\.length/);
  assert.match(realmWxml, /\{\{titleTotalCount\}\}/);
  assert.doesNotMatch(realmWxml, /titles\.length/);
  assert.match(realmJs, /function buildPanelVisibility/);
  assert.match(realmJs, /showRealmPanel/);
  assert.match(realmJs, /showTechniquePanel/);
  assert.match(realmJs, /showTitlesPanel/);
  assert.doesNotMatch(realmWxml, /activePanel ===/);
});
