const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

const indexJs = read("miniprogram", "pages", "index", "index.js");
const indexWxml = read("miniprogram", "pages", "index", "index.wxml");
const indexWxss = read("miniprogram", "pages", "index", "index.wxss");

function methodBody(source, methodName) {
  const start = source.indexOf(`${methodName}()`);
  assert.notEqual(start, -1, `${methodName} should exist`);
  const openBrace = source.indexOf("{", start);
  assert.notEqual(openBrace, -1, `${methodName} should have an opening brace`);
  let depth = 0;
  for (let i = openBrace; i < source.length; i += 1) {
    const char = source[i];
    if (char === "{") depth += 1;
    if (char === "}") depth -= 1;
    if (depth === 0) return source.slice(start, i + 1);
  }
  assert.fail(`${methodName} should have a closing brace`);
}

function firstMatch(source, pattern, label) {
  const match = source.match(pattern);
  assert.ok(match, `${label} should exist`);
  return match[0];
}

test("home qi seal shows a local heart tip instead of navigating away", () => {
  assert.match(indexWxml, /class="qi-seal"/);
  assert.match(indexWxml, /bindtap="tapQiSeal"/);
  assert.match(indexWxml, /aria-label="查看今日心诀"/);
  assert.match(indexWxml, /class="qi-seal__value"\>\{\{qiGainedDisplay\}\}/);
  assert.match(indexWxml, /class="qi-seal__label"\>今日炼化/);
  assert.match(indexJs, /const HEART_TIPS = \[/);
  assert.match(indexJs, /function formatHeartTip/);
  assert.match(indexJs, /titleStripLabel:\s*"当前称号"/);
  assert.match(indexJs, /titleStripText:\s*"未获称号"/);
  assert.match(indexJs, /tapQiSeal\(\)/);
  assert.match(methodBody(indexJs, "tapQiSeal"), /titleStripLabel:\s*"心诀"/);
  assert.match(methodBody(indexJs, "tapQiSeal"), /titleStripText:\s*formatHeartTip/);
  assert.doesNotMatch(methodBody(indexJs, "tapQiSeal"), /wx\.switchTab/);
  assert.doesNotMatch(methodBody(indexJs, "tapQiSeal"), /wx\.navigateTo/);
  assert.doesNotMatch(methodBody(indexJs, "tapQiSeal"), /wx\.cloud\.callFunction/);
  assert.doesNotMatch(indexJs, /goLogs\(\)/);
});

test("home qi seal clears the heart-tip timer when leaving the page", () => {
  assert.match(indexJs, /clearQiTitleTimer\(\)/);
  assert.match(indexJs, /onHide\(\)[\s\S]*this\.clearQiTitleTimer\(\)[\s\S]*\}/);
  assert.match(indexJs, /onUnload\(\)[\s\S]*this\.clearQiTitleTimer\(\)[\s\S]*\}/);
  assert.match(methodBody(indexJs, "tapQiSeal"), /this\.clearQiTitleTimer\(\)/);
});

test("qi seal uses the original circular marker style without furnace line art", () => {
  const qiSealWxml = firstMatch(indexWxml, /<view class="qi-seal"[\s\S]*?<\/view>/, "qi seal block");

  assert.doesNotMatch(indexWxml, /炉耳/);
  assert.match(qiSealWxml, /今日炼化/);
  assert.doesNotMatch(qiSealWxml, /灵气<\/text>/);
  assert.match(indexWxss, /\.qi-seal\s*{/);
  assert.match(indexWxss, /\.qi-seal--pressed/);
  assert.match(indexWxss, /border-radius:\s*50%/);
  assert.match(indexWxss, /height:\s*154rpx/);
  assert.match(indexWxss, /width:\s*154rpx/);
  assert.match(indexWxss, /radial-gradient\(circle at 34% 24%/);
  assert.match(indexWxss, /inset 0 -8rpx 18rpx/);
  assert.match(indexWxss, /\.qi-seal::before/);
  assert.match(indexWxss, /text-shadow:\s*0 2rpx 5rpx/);
  assert.match(indexWxss, /\.home-page \.primary-button[\s\S]*linear-gradient\(145deg, #25b596/);
  assert.match(indexWxss, /transform:\s*scale\(0\.96\)/);
  assert.match(indexWxss, /transition:\s*transform 140ms ease,\s*box-shadow 140ms ease/);
  assert.doesNotMatch(indexWxss, /\.qi-seal--pressed\s*{[\s\S]*?opacity:/);
  assert.doesNotMatch(indexWxss, /\.qi-badge/);
  assert.doesNotMatch(indexWxss, /\.qi-furnace/);
  assert.doesNotMatch(indexWxss, /\.furnace-mark/);
  assert.doesNotMatch(indexWxml, /furnace-mark/);
  assert.doesNotMatch(indexWxml, /qi-furnace/);
  assert.doesNotMatch(indexWxss, /qi-heart-tip/);
  assert.doesNotMatch(indexWxml, /qi-heart-tip/);
  assert.doesNotMatch(indexWxss, /@keyframes\s+qi-seal-press/);
  assert.doesNotMatch(indexWxss, /transition:\s*all/);
});
