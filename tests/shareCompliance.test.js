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
    // 标题与海报文案已移到工具层与 canvas 绘制层，一并纳入合规扫描。
    "miniprogram/utils/share.js",
    "miniprogram/utils/shareCard.js",
  ];
  const text = shareFiles.map(read).join("\n");

  for (const forbidden of ["修仙", "宗门", "邀请好友助力", "助力", "分享奖励", "奖励已到账", "已转发"]) {
    assert.equal(text.includes(forbidden), false, `share layer should not contain ${forbidden}`);
  }

  assert.match(text, /今日步数，炼成修为/);
  assert.match(text, /今日步数修行记录/);
  assert.match(text, /今日获得/);
});

test("home share entry is framed as a step card, not a cultivation reward", () => {
  const homeWxml = read("miniprogram/pages/index/index.wxml");
  assert.match(homeWxml, /生成今日步数卡/);
  assert.doesNotMatch(homeWxml, /生成今日修行卡/);
});

test("share card shows the real cultivation stage and current highlight", () => {
  const homeJs = read("miniprogram/pages/index/index.js");
  const shareJs = read("miniprogram/pages/share/share.js");
  const shareWxml = read("miniprogram/pages/share/share.wxml");
  const shareCardJs = read("miniprogram/utils/shareCard.js");

  assert.match(homeJs, /currentRealm:\s*this\.data\.currentRealm/);
  assert.match(homeJs, /nextRealmName:\s*this\.data\.nextRealmName/);
  assert.match(homeJs, /remainingQiDisplay:\s*this\.data\.remainingQiDisplay/);
  // 卡片正文已改由 canvas 绘制：字段仍取真实结算值，缺数据时显式写“未记录”。
  assert.match(shareCardJs, /"未记录"/);
  assert.match(shareCardJs, /\["当前境界", card\.currentRealm\]/);
  assert.match(shareCardJs, /\["下一境界", card\.nextRealmProgressText\]/);
  assert.match(shareCardJs, /card\.highlight\.title/);
  assert.match(shareCardJs, /function drawShareCanvas/);
  assert.match(shareCardJs, /drawHighlight\(ctx, card/);
  assert.match(shareCardJs, /drawNumber\(ctx, card\.rawStepsDisplay/);
  assert.match(shareJs, /generateShareImages/);
  assert.doesNotMatch(shareWxml, /当前阶段/);
  assert.doesNotMatch(shareWxml, /记录日期/);
  assert.doesNotMatch(shareWxml, /\{\{card\.date\}\}/);
  assert.doesNotMatch(shareWxml, /class="seal"/);
});
