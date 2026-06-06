const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

function cssBlock(source, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(`${escaped}\\s*{([\\s\\S]*?)}`));
  assert.ok(match, `${selector} should exist`);
  return match[1];
}

function mediaBlock(source, query) {
  const start = source.indexOf(`@media screen and (${query})`);
  assert.notEqual(start, -1, `${query} media block should exist`);
  const next = source.indexOf("\n@media", start + 1);
  return source.slice(start, next === -1 ? source.length : next);
}

test("home action buttons are centered in remaining viewport space instead of leaving a bottom blank area", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  assert.match(wxml, /actionZoneClass/);
  assert.match(wxml, /class="actions bottom-actions"/);

  const homePage = cssBlock(wxss, ".home-page");
  const actionZone = cssBlock(wxss, ".home-action-zone");
  const actions = cssBlock(wxss, ".actions");

  assert.match(homePage, /display:\s*flex/);
  assert.match(homePage, /flex-direction:\s*column/);
  assert.match(homePage, /min-height:\s*calc\(100vh - 48rpx\)/);
  assert.match(actionZone, /align-items:\s*center/);
  assert.match(actionZone, /display:\s*flex/);
  assert.match(actionZone, /flex:\s*1/);
  assert.match(actionZone, /justify-content:\s*center/);
  assert.match(actions, /margin:\s*0/);
});

test("home page has responsive rules for compact and large phones", () => {
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  assert.match(wxss, /@media screen and \(max-width:\s*390px\)/);
  assert.match(wxss, /@media screen and \(max-width:\s*340px\)/);
  assert.match(wxss, /@media screen and \(min-width:\s*430px\)/);
  assert.match(wxss, /\.qi-seal[\s\S]*height:\s*140rpx/);
  assert.match(wxss, /\.qi-seal__value[\s\S]*max-width:\s*112rpx/);
  assert.match(wxss, /\.headline[\s\S]*font-size:\s*34rpx/);
  assert.match(wxss, /\.title-strip-value[\s\S]*text-overflow:\s*ellipsis/);
  assert.doesNotMatch(wxss, /qi-heart-tip/);
});

test("home page keeps bottom action buttons clear of the tabbar on iPhone 13 mini", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");
  const js = read("miniprogram", "pages", "index", "index.js");
  const wxss = read("miniprogram", "pages", "index", "index.wxss");
  const compactPhone = mediaBlock(wxss, "max-width: 390px");

  assert.match(wxml, /<view class="\{\{actionZoneClass\}\}">/);
  assert.match(js, /actionZoneClass:\s*"home-action-zone"/);
  assert.match(js, /actionZoneClass:\s*encounter\s*\?\s*"home-action-zone home-action-zone--with-encounter"\s*:\s*"home-action-zone"/);
  assert.doesNotMatch(compactPhone, /\.home-page\s*{[\s\S]*padding-bottom:\s*112rpx/);
  assert.match(compactPhone, /\.home-action-zone\s*{[\s\S]*min-height:\s*104rpx/);
  assert.match(compactPhone, /\.home-action-zone\s*{[\s\S]*padding:\s*10rpx 0 14rpx/);
  assert.match(compactPhone, /\.home-action-zone--with-encounter\s*{[\s\S]*padding-bottom:\s*148rpx/);
  assert.match(compactPhone, /\.home-page \.primary-button,\s*\.home-page \.secondary-button\s*{[\s\S]*height:\s*76rpx/);
  assert.match(compactPhone, /\.home-page \.primary-button,\s*\.home-page \.secondary-button\s*{[\s\S]*line-height:\s*76rpx/);
});

test("home page keeps encounter action buttons clear of the tabbar on wider phones", () => {
  const wxss = read("miniprogram", "pages", "index", "index.wxss");
  const baseStyles = wxss.slice(0, wxss.indexOf("@media screen and (max-width: 340px)"));
  const encounterActionZone = cssBlock(baseStyles, ".home-action-zone--with-encounter");

  assert.match(encounterActionZone, /padding-bottom:\s*148rpx/);
});

test("home hero does not render a top-right decorative footprint marker", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  assert.doesNotMatch(wxml, /class="walk-footprint"/);
  assert.doesNotMatch(wxml, /class="walk-footprint__icon"/);
  assert.doesNotMatch(wxml, /class="walk-footprint__sole"/);
  assert.doesNotMatch(wxml, /class="walk-footprint__toe/);
  assert.doesNotMatch(wxml, /class="date-chip foot-chip"/);
  assert.doesNotMatch(wxml, /class="footprint-outline"/);
  assert.doesNotMatch(wxml, /class="foot-sole"/);
  assert.doesNotMatch(wxml, /class="toe toe-/);
  assert.doesNotMatch(wxml, /aria-label="今日行走标记"/);
  assert.doesNotMatch(wxml, /footprint-left/);
  assert.doesNotMatch(wxml, /footprint-right/);
  assert.doesNotMatch(wxml, /<view class="date-chip">\{\{today\}\}<\/view>/);
  assert.doesNotMatch(wxss, /\.walk-footprint\s*{/);
  assert.doesNotMatch(wxss, /\.walk-footprint\.small\s*{/);
  assert.doesNotMatch(wxss, /\.walk-footprint__icon\s*{/);
  assert.doesNotMatch(wxss, /\.walk-footprint__sole\s*{/);
  assert.doesNotMatch(wxss, /\.walk-footprint__toe\s*{/);
  assert.doesNotMatch(wxss, /--walk-main/);
  assert.doesNotMatch(wxss, /\.date-chip\s*{/);
  assert.doesNotMatch(wxss, /\.footprint-outline\s*{/);
  assert.doesNotMatch(wxss, /\.foot-sole\s*{/);
  assert.doesNotMatch(wxss, /\.toe\s*{/);
  assert.doesNotMatch(wxss, /@media screen and \(max-width:\s*340px\)\s*{[\s\S]*?\.hero-top,/);
});

test("home heart-tip row keeps a stable height when the qi seal is tapped", () => {
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  const titleStrip = cssBlock(wxss, ".title-strip");
  const titleValue = cssBlock(wxss, ".title-strip-value");

  assert.match(titleStrip, /min-height:\s*72rpx/);
  assert.match(titleStrip, /box-sizing:\s*border-box/);
  assert.match(titleStrip, /overflow:\s*hidden/);
  assert.match(titleValue, /min-width:\s*0/);
  assert.match(titleValue, /text-overflow:\s*ellipsis/);
  assert.match(titleValue, /white-space:\s*nowrap/);
});

test("home realm meta clearly labels remaining qi and keeps readable spacing", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");
  const wxss = read("miniprogram", "pages", "index", "index.wxss");
  const progressMeta = cssBlock(wxss, ".progress-meta");

  assert.match(wxml, /还需 \{\{remainingQiDisplay\}\} 灵气/);
  assert.match(progressMeta, /line-height:\s*1\.55/);
  assert.match(progressMeta, /margin-top:\s*18rpx/);
});

test("home page keeps first screen copy compact after font increase", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");

  assert.match(wxml, /<view class="metric-label">今日步数<\/view>/);
  assert.doesNotMatch(wxml, /今日有效步数/);
  assert.match(wxml, /同步步数并炼化/);
  assert.doesNotMatch(wxml, /同步微信步数并炼化/);
  assert.doesNotMatch(wxml, /残页 \{\{fragmentsText\}\}/);
  assert.doesNotMatch(wxml, /smallCycleProgressText/);
  assert.match(wxml, /class="technique-theme-text"\>\{\{techniqueTheme\}\}/);
});
