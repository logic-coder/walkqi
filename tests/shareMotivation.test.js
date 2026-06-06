const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

function assertInOrder(source, patterns) {
  let previousIndex = -1;
  for (const pattern of patterns) {
    const index = source.indexOf(pattern);
    assert.notEqual(index, -1, `${pattern} should exist`);
    assert.ok(index > previousIndex, `${pattern} should appear after the previous pattern`);
    previousIndex = index;
  }
}

const indexJs = read("miniprogram", "pages", "index", "index.js");
const indexWxml = read("miniprogram", "pages", "index", "index.wxml");
const indexWxss = read("miniprogram", "pages", "index", "index.wxss");
const shareJs = read("miniprogram", "pages", "share", "share.js");
const shareWxml = read("miniprogram", "pages", "share", "share.wxml");
const shareWxss = read("miniprogram", "pages", "share", "share.wxss");
const shareUtil = read("miniprogram", "utils", "share.js");

test("home sync result creates manual result panel and auto lightweight tip", () => {
  assert.match(indexJs, /syncResultHighlight:\s*\{/);
  assert.match(indexJs, /showSyncResultPanel:\s*false/);
  assert.match(indexJs, /showAutoSyncTip:\s*false/);
  assert.match(indexJs, /const previousView = \{/);
  assert.match(indexJs, /this\.applyProfile\(cultivateResult\.data \|\| \{\}\);[\s\S]*this\.buildSyncResultHighlight\(\{/);
  assert.match(indexJs, /this\.showSyncResultFeedback\(highlight,\s*syncSource\)/);
  assert.match(indexJs, /showSyncResultFeedback\(highlight,\s*syncSource\)/);
  assert.match(indexJs, /if \(syncSource === "auto"\) \{/);
  assert.match(indexJs, /showAutoSyncTip:\s*highlight\.shareable/);
  assert.match(indexJs, /showSyncResultPanel:\s*highlight\.shareable/);
  assert.match(indexWxml, /class="sync-result-card surface"/);
  assert.match(indexWxml, /class="auto-sync-tip surface"/);
  assert.match(indexWxml, /bindtap="goShare"[\s\S]*分享今日亮点/);
  assert.doesNotMatch(indexWxml, /分享这次突破/);
  assert.match(indexWxml, /bindtap="dismissSyncResult"/);
  assert.match(indexWxss, /\.sync-result-card/);
  assert.match(indexWxss, /\.auto-sync-tip/);
});

test("ordinary manual step sync does not open result panel or prompt sharing", () => {
  assert.match(indexJs, /type:\s*"steps"[\s\S]*shareable:\s*false/);
  assert.doesNotMatch(indexJs, /shareable:\s*syncSource !== "auto"/);
  assert.match(indexJs, /showSyncResultPanel:\s*highlight\.shareable/);
});

test("home highlight priority prefers realm, then title, technique, encounter, steps", () => {
  assert.match(indexJs, /buildSyncResultHighlight\(\{/);
  assertInOrder(indexJs, [
    "previousView.currentRealm !== this.data.currentRealm",
    "titleUnlockedIds.length > 0",
    "previousView.techniqueDay < 7",
    "!previousView.hasEncounter && this.data.hasEncounter",
    "deltaQi > 0 || rawSteps > 0",
  ]);
});

test("share snapshot carries highlight and dynamic cover input fields", () => {
  assert.match(indexJs, /syncResultHighlight:\s*this\.data\.syncResultHighlight/);
  assert.match(indexJs, /rawStepsDisplay:\s*this\.data\.validStepsDisplay/);
  assert.match(indexJs, /qiGained:\s*this\.data\.qiGained/);
  assert.match(indexJs, /qiGainedDisplay:\s*this\.data\.qiGainedDisplay/);
  assert.match(indexJs, /nextRealmName:\s*this\.data\.nextRealmName/);
  assert.match(indexJs, /remainingQi:\s*this\.data\.remainingQi/);
  assert.match(indexJs, /remainingQiDisplay:\s*this\.data\.remainingQiDisplay/);
});

test("share page preserves the home step display cap when available", () => {
  assert.match(shareJs, /card\.rawStepsDisplay = saved\.rawStepsDisplay \|\| formatFriendlyNumber\(card\.validSteps \|\| card\.rawSteps\)/);
  assert.doesNotMatch(shareJs, /card\.rawStepsDisplay = formatFriendlyNumber\(card\.rawSteps\)/);
});

test("share page reads highlight safely and generates a dynamic cover with static fallback", () => {
  assert.match(shareJs, /SHARE_COVER_IMAGE/);
  assert.match(shareJs, /highlight:\s*DEFAULT_HIGHLIGHT/);
  assert.match(shareJs, /normalizeHighlight\(saved\.syncResultHighlight/);
  assert.match(shareJs, /shareCoverImage:\s*SHARE_COVER_IMAGE/);
  assert.match(shareJs, /generateShareCover\(card\)/);
  assert.match(shareJs, /wx\.createCanvasContext\("shareCoverCanvas",\s*this\)/);
  assert.match(shareJs, /wx\.canvasToTempFilePath/);
  assert.match(shareJs, /imageUrl:\s*this\.data\.shareCoverImage \|\| SHARE_COVER_IMAGE/);
  assert.match(shareWxml, /wx:if="\{\{card\.hasHighlight\}\}"/);
  assert.match(shareWxml, /\{\{card\.highlight\.title\}\}/);
  assert.match(shareWxml, /\{\{card\.qiGainedDisplay\}\}/);
  assert.match(shareWxml, /canvas-id="shareCoverCanvas"/);
  assert.match(shareWxss, /\.share-cover-canvas/);
  assert.match(shareUtil, /function buildAppMessageShare\(shareSource = "home", imageUrl = SHARE_COVER_IMAGE\)/);
  assert.doesNotMatch(shareUtil, /HIGHLIGHT_PHRASES|buildShareTitle|buildTimelineTitle|getShareGuidance/);
});

test("ordinary step days do not render a fake share highlight or duplicate slogans", () => {
  assert.match(shareJs, /function hasMeaningfulHighlight\(highlight\)/);
  assert.match(shareJs, /return !\["none", "steps"\]\.includes\(highlight\.type\)/);
  assert.match(shareJs, /card\.hasHighlight = hasMeaningfulHighlight\(card\.highlight\)/);
  assert.match(shareJs, /buildShareCoverCopy\(card\)/);
  assert.match(shareJs, /heroLabel:\s*"今日步数"/);
  assert.match(shareJs, /heroValue:\s*card\.rawStepsDisplay/);
  for (const label of ["当前境界", "连续记录", "今日获得", "下一境界"]) {
    assert.match(shareJs, new RegExp(`label:\\s*"${label}"`));
  }
  assert.match(shareJs, /drawShareCoverRow\(ctx/);
  assert.doesNotMatch(shareJs, /ctx\.fillText\("今日步数修行记录"/);
  assert.doesNotMatch(shareJs, /brand:\s*"走路涨修为"/);
  assert.doesNotMatch(shareWxml, /card-eyebrow/);
  assert.doesNotMatch(shareWxml, /card-footer/);
  assert.doesNotMatch(shareWxml, /highlight-subtitle/);
});

test("sharing experience does not imply rewards or confirmed repost completion", () => {
  const text = [indexJs, indexWxml, shareJs, shareWxml, shareUtil].join("\n");
  for (const forbidden of ["邀请好友助力", "助力", "分享奖励", "奖励已到账", "已转发"]) {
    assert.equal(text.includes(forbidden), false, `share flow should not contain ${forbidden}`);
  }
});
