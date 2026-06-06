const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

test("share layer keeps restrained wording and avoids reward promises", () => {
  const shareFiles = [
    "miniprogram/pages/share/share.wxml",
    "miniprogram/pages/share/share.js",
    "miniprogram/pages/share/share.json",
  ];
  const text = shareFiles.map(read).join("\n");

  for (const forbidden of ["修仙", "宗门", "邀请好友助力", "助力", "分享奖励", "奖励已到账", "已转发"]) {
    assert.equal(text.includes(forbidden), false, `share layer should not contain ${forbidden}`);
  }

  assert.match(text, /今日步数，炼成修为/);
  assert.match(text, /<view class="card-title">今日步数修行记录<\/view>/);
  assert.match(text, /今日获得/);
});

test("home share entry is framed as a step card, not a cultivation reward", () => {
  const homeWxml = read("miniprogram/pages/index/index.wxml");
  assert.match(homeWxml, /生成今日步数卡/);
  assert.doesNotMatch(homeWxml, /生成今日修行卡/);
});

test("share card shows the real cultivation stage and current highlight", () => {
  const homeJs = read("miniprogram/pages/index/index.js");
  const shareWxml = read("miniprogram/pages/share/share.wxml");
  const shareJs = read("miniprogram/pages/share/share.js");
  const shareWxss = read("miniprogram/pages/share/share.wxss");

  assert.match(homeJs, /currentRealm:\s*this\.data\.currentRealm/);
  assert.match(homeJs, /nextRealmName:\s*this\.data\.nextRealmName/);
  assert.match(homeJs, /remainingQiDisplay:\s*this\.data\.remainingQiDisplay/);
  assert.match(shareJs, /currentRealm:\s*"未记录"/);
  assert.match(shareWxml, /当前境界/);
  assert.match(shareWxml, /\{\{card\.currentRealm\}\}/);
  assert.match(shareWxml, /下一境界/);
  assert.match(shareWxml, /\{\{card\.nextRealmProgressText\}\}/);
  assert.doesNotMatch(shareWxml, /当前阶段/);
  assert.doesNotMatch(shareWxml, /记录日期/);
  assert.doesNotMatch(shareWxml, /\{\{card\.date\}\}/);
  assert.match(shareWxml, /\{\{card\.highlight\.title\}\}/);
  assert.match(shareWxml, /class="trail-visual"/);
  assert.match(shareWxml, /class="realm-gate"/);
  assert.match(shareWxml, /class="realm-aura"/);
  assert.match(shareWxml, /class="hero-value-row"/);
  assert.doesNotMatch(shareWxml, /class="seal"/);
  assert.match(shareWxss, /\.trail-visual/);
  assert.match(shareWxss, /\.realm-gate/);
  assert.match(shareWxss, /\.realm-aura/);
  assert.doesNotMatch(shareWxss, /\.trail-path/);
  assert.match(shareWxss, /\.hero-value-row/);
  assert.match(shareWxss, /\.highlight-band/);
  assert.doesNotMatch(shareWxss, /\.seal\s*{/);
});
