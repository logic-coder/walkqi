const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

const indexWxml = read("miniprogram", "pages", "index", "index.wxml");
const indexWxss = read("miniprogram", "pages", "index", "index.wxss");
const logsWxml = read("miniprogram", "pages", "logs", "logs.wxml");
const realmWxml = read("miniprogram", "pages", "realm", "realm.wxml");
const shareWxml = read("miniprogram", "pages", "share", "share.wxml");
const shareWxss = read("miniprogram", "pages", "share", "share.wxss");

test("front-end value styling does not depend on fragile child selectors", () => {
  assert.match(indexWxml, /class="title-strip-label"/);
  assert.match(indexWxml, /class="title-strip-value"/);
  assert.match(indexWxss, /\.title-strip-label/);
  assert.match(indexWxss, /\.title-strip-value/);
  assert.doesNotMatch(indexWxss, /title-strip text:(first|last)-child/);

  // 分享页数值改由 canvas 绘制，不再用 WXML 子选择器定位数值节点。
  assert.doesNotMatch(shareWxss, /:first-child|:last-child/);
  assert.doesNotMatch(shareWxml, /card-line text:last-child/);
});

test("front-end templates keep conditional logic precomputed in page state", () => {
  for (const source of [indexWxml, logsWxml, realmWxml, shareWxml]) {
    assert.doesNotMatch(source, /\{\{[^}]*&&[^}]*\}\}/);
    assert.doesNotMatch(source, /\{\{[^}]*\|\|[^}]*\}\}/);
    assert.doesNotMatch(source, /\{\{[^}]*={2,3}[^}]*\}\}/);
    assert.doesNotMatch(source, /\{\{[^}]*![^}]*\}\}/);
  }

  assert.match(logsWxml, /wx:elif="\{\{showLoadingLogs\}\}"/);
  assert.match(realmWxml, /wx:if="\{\{showRealmPanel\}\}"/);
  assert.match(realmWxml, /wx:if="\{\{showTechniquePanel\}\}"/);
  assert.match(realmWxml, /wx:if="\{\{showTitlesPanel\}\}"/);
  assert.doesNotMatch(realmWxml, /realm-panel-content|technique-panel-content|titles-panel-content/);
});
