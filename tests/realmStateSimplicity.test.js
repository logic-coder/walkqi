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
  // 称号墙使用 titleWallHeader.totalCount 替代旧 titleTotalCount
  assert.doesNotMatch(realmJs, /titleTotalCount:\s*TITLES\.length/);
  assert.match(realmJs, /titleWallHeader:\s*buildTitleWallHeader\(null,\s*\[\]\)/);
  assert.match(realmJs, /const totalCount = TITLES\.length/);
  assert.match(realmWxml, /\{\{titleWallHeader\.totalCount\}\}/);
  assert.doesNotMatch(realmWxml, /\{\{titleTotalCount\}\}/);
  assert.doesNotMatch(realmWxml, /titles\.length/);
  assert.match(realmJs, /function buildPanelVisibility/);
  assert.match(realmJs, /showRealmPanel/);
  assert.match(realmJs, /showTechniquePanel/);
  assert.match(realmJs, /showTitlesPanel/);
  assert.doesNotMatch(realmWxml, /activePanel ===/);
});

test("realm technique collection avoids repeated locked copy and misleading rare fragment progress", () => {
  assert.doesNotMatch(realmWxml, /wx:if="\{\{item\.isLocked\}\}" class="scroll-hint">\{\{item\.progressText\}\}/);
  assert.match(realmJs, /nextRareTechniqueId/);
  assert.match(realmJs, /showFragmentProgress/);
  assert.doesNotMatch(realmJs, /else statusLabel = fragmentText/);
  assert.match(realmWxml, /wx:if="\{\{item\.showFragmentProgress\}\}"/);
});
