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
const shareJs = read("miniprogram", "pages", "share", "share.js");
const shareWxml = read("miniprogram", "pages", "share", "share.wxml");
const shareWxss = read("miniprogram", "pages", "share", "share.wxss");
const shareUtil = read("miniprogram", "utils", "share.js");
const shareCardUtil = read("miniprogram", "utils", "shareCard.js");

test("home sync result remains a genuine, manually triggered highlight", () => {
  assert.match(indexJs, /syncResultHighlight:\s*\{/);
  assert.match(indexJs, /showSyncResultPanel:\s*false/);
  assert.match(indexJs, /this\.applyProfile\(cultivateResult\.data \|\| \{\}\);[\s\S]*this\.buildSyncResultHighlight\(\{/);
  assert.match(indexWxml, /bindtap="goShare"[\s\S]*分享今日亮点/);
  assert.match(indexWxml, /bindtap="dismissSyncResult"/);
  assert.match(indexWxss, /\.sync-result-card/);
});

test("share snapshot retains today's source metrics and highlight", () => {
  assert.match(indexJs, /syncResultHighlight:\s*this\.data\.syncResultHighlight/);
  assert.match(indexJs, /rawStepsDisplay:\s*this\.data\.validStepsDisplay/);
  assert.match(indexJs, /qiGained:\s*this\.data\.qiGained/);
  assert.match(indexJs, /nextRealmName:\s*this\.data\.nextRealmName/);
});

test("share page restores today's cache before cloud reconciliation and guards stale callbacks", () => {
  assert.match(shareJs, /wx\.getStorageSync\("todayCultivation"\)/);
  assert.match(shareJs, /saved\.date === today/);
  assert.match(shareJs, /fetchShareProfile\(wx\)/);
  assert.match(shareJs, /isCurrentRequest\(requestGeneration\)/);
  assert.match(shareJs, /renderGeneration !== this\._renderGeneration/);
  assert.match(shareJs, /shareCard:\s*card/);
  assert.match(shareJs, /todayCultivation:\s*card/);
});

test("share uses one viewmodel for a cover and saveable poster", () => {
  assert.match(shareCardUtil, /COVER_SIZE = \{ width: 1000, height: 800 \}/);
  assert.match(shareCardUtil, /POSTER_SIZE = \{ width: 1000, height: 1400 \}/);
  assert.match(shareCardUtil, /SHARE_CODE_PATH = "\/images\/miniprogram-code\.png"/);
  assert.match(shareCardUtil, /getVerifiedShareCode/);
  assert.match(shareCardUtil, /src: SHARE_CODE_PATH/);
  assert.match(shareCardUtil, /highlight\.recovered === true/);
  assert.match(shareCardUtil, /highlight\.source === "recovery"/);
  assert.match(shareCardUtil, /type === "realm_up" \? "境界突破"/);
  assert.match(shareJs, /wx\.saveImageToPhotosAlbum/);
  assert.match(shareJs, /isImageAvailable\(wx, posterPath\)/);
  assert.match(shareJs, /wx\.openSetting/);
  assert.match(shareJs, /images\.coverPath \|\| SHARE_COVER_IMAGE/);
  assert.match(shareJs, /posterError:\s*!posterPath/);
  assert.match(shareWxml, /src="\{\{posterImage\}\}"/);
  assert.match(shareWxml, /bindtap="onRetryGenerate"/);
});

test("sharing keeps the existing title contract and exposes only deliberate actions", () => {
  assert.match(shareJs, /getShareImage\(\)/);
  assert.match(shareJs, /buildAppMessageShare\("card",\s*image\)/);
  assert.match(shareJs, /return SHARE_COVER_IMAGE;/);
  assert.match(shareJs, /buildTimelineShare\("card_timeline"/);
  assert.match(shareWxml, /open-type="share"/);
  assert.match(shareWxml, /分享给好友/);
  assert.match(shareWxml, /保存图片/);
  assert.match(shareWxss, /env\(safe-area-inset-bottom\)/);
  assert.doesNotMatch(shareJs, /showToast/);
  assert.doesNotMatch(shareJs, /分享成功|已转发/);
  assert.match(shareUtil, /function buildAppMessageShare\(shareSource = "home", imageUrl = SHARE_COVER_IMAGE\)/);
  assert.match(shareUtil, /title: SHARE_TITLE_DEFAULT/);
});

test("ordinary step sync does not show a fake highlight or reward claim", () => {
  const text = [indexJs, indexWxml, shareJs, shareWxml, shareUtil, shareCardUtil].join("\n");
  for (const forbidden of ["邀请好友助力", "分享奖励", "奖励已到账", "已转发"]) {
    assert.equal(text.includes(forbidden), false, `share flow should not contain ${forbidden}`);
  }
  assert.match(shareCardUtil, /highlight\.shareable !== true/);
});
