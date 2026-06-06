const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

test("front-facing pages avoid internal or redundant explanatory copy", () => {
  const logs = read("miniprogram", "pages", "logs", "logs.wxml");
  const settings = read("miniprogram", "pages", "settings", "settings.wxml");
  const shareWxml = read("miniprogram", "pages", "share", "share.wxml");
  const shareJs = read("miniprogram", "pages", "share", "share.js");
  const realm = read("miniprogram", "pages", "realm", "realm.wxml");

  assert.doesNotMatch(logs, /每一条记录按当天累计结算后的步数与灵气展示/);
  assert.doesNotMatch(settings, /MVP|首版/);
  assert.doesNotMatch(settings, /同步微信步数并炼化/);
  assert.match(settings, /同步步数并炼化/);
  assert.doesNotMatch(shareWxml, /记录状态/);
  assert.doesNotMatch(shareJs, /recordStatus/);
  assert.doesNotMatch(realm, /累计轮次/);
});
