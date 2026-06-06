const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

const appWxss = read("miniprogram", "app.wxss");
const indexWxml = read("miniprogram", "pages", "index", "index.wxml");
const realmWxml = read("miniprogram", "pages", "realm", "realm.wxml");
const realmWxss = read("miniprogram", "pages", "realm", "realm.wxss");
const logsWxss = read("miniprogram", "pages", "logs", "logs.wxss");
const shareWxml = read("miniprogram", "pages", "share", "share.wxml");
const shareWxss = read("miniprogram", "pages", "share", "share.wxss");
const settingsWxml = read("miniprogram", "pages", "settings", "settings.wxml");
const indexWxss = read("miniprogram", "pages", "index", "index.wxss");
const settingsWxss = read("miniprogram", "pages", "settings", "settings.wxss");

test("front-end controls use a consistent press feedback without transition-all", () => {
  const allWxss = [appWxss, realmWxss, logsWxss, shareWxss].join("\n");
  assert.match(appWxss, /\.soft-press\s*{/);
  assert.match(appWxss, /transform:\s*scale\(0\.96\)/);
  assert.match(indexWxml, /hover-class="soft-press"/);
  assert.match(realmWxml, /hover-class="soft-press"/);
  assert.match(shareWxml, /hover-class="soft-press"/);
  assert.match(settingsWxml, /hover-class="soft-press"/);
  assert.doesNotMatch(allWxss, /transition:\s*all/);
});

test("home and logs use lightweight CSS trail motifs without image assets", () => {
  const motifSource = [indexWxml, indexWxss, logsWxss].join("\n");

  assert.match(indexWxss, /\.cultivation-hero::before\s*{/);
  assert.match(indexWxss, /\.hero-main[\s\S]*z-index:\s*1/);
  assert.match(logsWxss, /\.log-trail\s*{/);
  assert.match(logsWxss, /\.log-trail-line\s*{/);
  assert.match(logsWxss, /\.log-trail-dot\s*{/);
  assert.match(logsWxss, /\.log-row:first-child[\s\S]*\.log-trail-line/);
  assert.match(logsWxss, /\.log-row:last-child[\s\S]*\.log-trail-line/);
  assert.doesNotMatch(motifSource, /url\(|canvas/i);
});

test("dynamic numeric values use tabular figures across secondary pages", () => {
  assert.match(logsWxss, /font-variant-numeric:\s*tabular-nums/);
  assert.match(realmWxss, /\.fragment-count[\s\S]*font-variant-numeric:\s*tabular-nums/);
  assert.match(realmWxss, /\.title-count[\s\S]*font-variant-numeric:\s*tabular-nums/);
  assert.match(shareWxss, /\.card-value[\s\S]*font-variant-numeric:\s*tabular-nums/);
});

test("realm interactive controls keep comfortable touch targets", () => {
  assert.match(realmWxss, /\.panel-tab[\s\S]*height:\s*72rpx/);
  assert.match(realmWxss, /\.realm-group[\s\S]*height:\s*72rpx/);
  assert.match(realmWxss, /\.mini-button[\s\S]*height:\s*76rpx/);
  assert.match(realmWxss, /\.title-badge[\s\S]*min-height:\s*64rpx/);
});

test("realm collection tiers keep title wall quiet and rare scrolls distinctive", () => {
  assert.doesNotMatch(realmWxml, /badge-hint/);
  assert.doesNotMatch(realmWxml, /item\.hint/);
  assert.match(realmWxml, /secret-corner/);
  assert.match(realmWxss, /\.secret-corner\s*{/);
  assert.match(realmWxss, /\.secret-scroll\s*{[\s\S]*position:\s*relative/);
});

test("realm long-list layout stays readable above the tabbar", () => {
  assert.match(realmWxss, /\.realm-page\s*{[\s\S]*padding-bottom:\s*168rpx/);
  assert.match(realmWxss, /\.realm-group-scroll::after\s*{[\s\S]*linear-gradient/);
  assert.match(realmWxss, /\.realm-groups\s*{[\s\S]*padding:\s*4rpx 52rpx 10rpx 2rpx/);
  assert.match(realmWxss, /\.realm-item\.active\s*{[\s\S]*border-left:\s*6rpx solid #1ba784/);
});

test("global page shell adapts spacing for compact and large phones", () => {
  assert.match(appWxss, /background-color:\s*#eef7f2/);
  assert.match(indexWxss, /\.home-page\s*{[\s\S]*background-color:\s*#eef7f2/);
  assert.doesNotMatch(appWxss, /\.muted\s*{/);
  assert.doesNotMatch(appWxss, /\.page-lead\s*{/);
  assert.match(appWxss, /@media screen and \(max-width:\s*390px\)/);
  assert.match(appWxss, /padding-left:\s*24rpx/);
  assert.match(appWxss, /padding-right:\s*24rpx/);
  assert.match(appWxss, /@media screen and \(min-width:\s*430px\)/);
  assert.match(appWxss, /max-width:\s*900rpx/);
});

test("core mobile text is large enough while preserving overflow guards", () => {
  assert.match(indexWxss, /\.metric-label,\s*\n\.quick-label,\s*\n\.realm-label\s*{[\s\S]*font-size:\s*26rpx/);
  assert.match(indexWxss, /\.quick-value\s*{[\s\S]*font-size:\s*34rpx/);
  assert.match(indexWxss, /\.technique-theme-row\s*{[\s\S]*font-size:\s*25rpx/);
  assert.match(indexWxss, /\.progress-meta\s*{[\s\S]*font-size:\s*26rpx/);
  assert.match(indexWxss, /\.technique-theme-text\s*{[\s\S]*text-overflow:\s*ellipsis/);
  assert.doesNotMatch(indexWxml, /technique-meta|small-cycle-text/);
  assert.doesNotMatch(indexWxss, /\.technique-meta|\.small-cycle-text/);

  assert.match(realmWxss, /\.realm-need\s*{[\s\S]*font-size:\s*26rpx/);
  assert.match(realmWxss, /\.practice-extra\s*{[\s\S]*font-size:\s*25rpx/);
  assert.match(realmWxss, /\.scroll-direction\s*{[\s\S]*font-size:\s*25rpx/);
  assert.match(realmWxss, /\.practice-theme\s*{[\s\S]*text-overflow:\s*ellipsis/);
  assert.match(realmWxss, /\.practice-small-cycle\s*{[\s\S]*flex-shrink:\s*0/);

  assert.match(logsWxss, /\.log-breakdown\s*{[\s\S]*font-size:\s*23rpx/);
  assert.match(shareWxss, /@media screen and \(max-width:\s*340px\)[\s\S]*\.hero-value\s*{[\s\S]*font-size:\s*76rpx/);
  assert.match(shareWxss, /@media screen and \(max-width:\s*340px\)[\s\S]*\.card-cell\s*{[\s\S]*min-height:\s*74rpx/);
  assert.match(settingsWxss, /\.info-text\s*{[\s\S]*font-size:\s*30rpx/);
});
