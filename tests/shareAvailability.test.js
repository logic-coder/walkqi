const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

function read(...parts) {
  return fs.readFileSync(path.join(root, ...parts), "utf8");
}

function assertPng(relativePath) {
  const filePath = path.join(root, relativePath);
  const bytes = fs.readFileSync(filePath);
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  assert.ok(bytes.length > 1000, `${relativePath} should be a real cover image`);
}

test("home page exposes friend and timeline sharing with a cover image", () => {
  const js = read("miniprogram", "pages", "index", "index.js");
  const shareUtil = read("miniprogram", "utils", "share.js");

  assert.match(js, /enableHomeShareMenu\(\)/);
  assert.match(js, /menus:\s*\[\s*"shareAppMessage",\s*"shareTimeline"\s*\]/);
  assert.match(js, /onShareAppMessage\(options = \{\}\)/);
  assert.match(js, /onShareTimeline\(\)/);
  assert.match(js, /trackEvent\("share_intent"/);
  assert.match(js, /shareSource:\s*"home"/);
  assert.match(js, /shareSource:\s*"timeline"/);
  assert.match(js, /buildAppMessageShare\("home"\)/);
  assert.match(js, /buildTimelineShare\("timeline"\)/);
  assert.match(shareUtil, /const SHARE_COVER_IMAGE = "\/images\/share-cover\.png"/);
  assert.match(shareUtil, /path:\s*`\/pages\/index\/index\?fromShare=1&shareSource=\$\{source\}`/);
  assert.match(shareUtil, /query:\s*`fromShare=1&shareSource=\$\{source\}`/);
  assert.match(shareUtil, /imageUrl:\s*imageUrl \|\| SHARE_COVER_IMAGE/);
  assertPng("miniprogram/images/share-cover.png");
});

test("share card button uses the same friend-share contract and cover image", () => {
  const js = read("miniprogram", "pages", "share", "share.js");
  const wxml = read("miniprogram", "pages", "share", "share.wxml");

  assert.match(wxml, /open-type="share"/);
  assert.match(js, /menus:\s*\[\s*"shareAppMessage",\s*"shareTimeline"\s*\]/);
  assert.match(js, /onShareAppMessage\(options = \{\}\)/);
  assert.match(js, /onShareTimeline\(\)/);
  assert.match(js, /shareSource:\s*"card"/);
  assert.match(js, /shareSource:\s*"card_timeline"/);
  assert.match(js, /triggerSource:\s*options\.from \|\| "button"/);
  assert.match(js, /getShareImage\(\)/);
  assert.match(js, /buildAppMessageShare\("card",\s*image\)/);
  assert.match(js, /return SHARE_COVER_IMAGE;/);
});
