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

test("home action bar is pinned above the tabbar instead of trailing the page content", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  assert.match(wxml, /<view class="home-action-zone">/);
  assert.match(wxml, /class="actions bottom-actions"/);

  const homePage = cssBlock(wxss, ".home-page");
  const actionZone = cssBlock(wxss, ".home-action-zone");
  const actions = cssBlock(wxss, ".actions");

  // 微信流量主自动插入的横幅广告会改变页面高度，操作栏必须脱离文档流才稳定可见。
  assert.match(actionZone, /position:\s*fixed/);
  assert.match(actionZone, /bottom:\s*0/);
  assert.match(actionZone, /left:\s*0/);
  assert.match(actionZone, /right:\s*0/);
  assert.match(actionZone, /z-index:\s*\d+/);
  assert.match(actionZone, /max-width:\s*860rpx/);
  assert.match(actionZone, /align-items:\s*center/);
  assert.match(actionZone, /display:\s*flex/);
  assert.match(actionZone, /justify-content:\s*center/);
  assert.doesNotMatch(actionZone, /flex:\s*1/);

  // 页面按操作栏高度预留底部空间，避免遮住最后一屏内容。
  assert.match(homePage, /display:\s*flex/);
  assert.match(homePage, /flex-direction:\s*column/);
  assert.match(homePage, /min-height:\s*calc\(100vh - 48rpx\)/);
  assert.match(homePage, /padding-bottom:\s*152rpx/);
  assert.match(actions, /margin:\s*0/);

  // 操作栏上沿加渐隐层，让滚进来的内容淡出而不是被硬切；该层必须穿透点击。
  const fade = cssBlock(wxss, ".home-action-zone::before");
  assert.match(fade, /linear-gradient\(180deg, rgba\(238, 247, 242, 0\)/);
  assert.match(fade, /bottom:\s*100%/);
  assert.match(fade, /pointer-events:\s*none/);

  // 奇遇卡片不再需要单独打底部补丁，固定栏统一解决遮挡。
  assert.doesNotMatch(wxss, /home-action-zone--with-encounter/);
  assert.doesNotMatch(wxml, /actionZoneClass/);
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

test("home action bar and its reserved space follow the compact phone breakpoint", () => {
  const wxss = read("miniprogram", "pages", "index", "index.wxss");
  const compactPhone = mediaBlock(wxss, "max-width: 390px");

  assert.match(compactPhone, /\.home-page\s*{[\s\S]*padding-bottom:\s*132rpx/);
  assert.match(compactPhone, /\.home-action-zone\s*{[\s\S]*min-height:\s*104rpx/);
  assert.match(compactPhone, /\.home-action-zone\s*{[\s\S]*padding:\s*10rpx 24rpx 14rpx/);
  assert.match(compactPhone, /\.home-page \.primary-button,\s*\.home-page \.secondary-button\s*{[\s\S]*height:\s*76rpx/);
  assert.match(compactPhone, /\.home-page \.primary-button,\s*\.home-page \.secondary-button\s*{[\s\S]*line-height:\s*76rpx/);
});

test("stacked narrow-phone action bar reserves a taller bottom area", () => {
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  assert.match(wxss, /\.actions\s*{[\s\S]*flex-direction:\s*column/);
  // 该断点必须排在 390px 之后，否则会被那一档的留白覆盖。
  assert.match(
    wxss,
    /@media screen and \(max-width:\s*340px\)\s*{\s*\.home-page\s*{\s*padding-bottom:\s*246rpx/,
  );
});

test("home action bar keeps the wide-phone gutters and clearance", () => {
  const wxss = read("miniprogram", "pages", "index", "index.wxss");
  const widePhone = mediaBlock(wxss, "min-width: 430px");

  assert.match(widePhone, /\.home-page\s*{[\s\S]*padding-bottom:\s*192rpx/);
  assert.match(widePhone, /\.home-action-zone\s*{[\s\S]*max-width:\s*900rpx/);
  assert.match(widePhone, /\.home-action-zone\s*{[\s\S]*padding:\s*18rpx 32rpx 22rpx/);
});

test("reserved bottom space covers the fixed action bar at every breakpoint", () => {
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  function valueOf(block, prop) {
    const match = block.match(new RegExp(`(?:^|[;\\s])${prop}:\\s*([\\d.]+)rpx`));
    assert.ok(match, `${prop} should be declared in rpx`);
    return Number(match[1]);
  }

  function paddingParts(block) {
    const match = block.match(/padding:\s*([^;]+);/);
    assert.ok(match, "padding shorthand should exist");
    const parts = match[1].trim().split(/\s+/).map((item) => Number(item.replace("rpx", "")));
    const [top, right = top, bottom = top, left = right] = parts;
    return { top, right, bottom, left };
  }

  const compact = mediaBlock(wxss, "max-width: 390px");
  const narrowZone = mediaBlock(wxss, "max-width: 340px");
  // 极窄屏的底部留白写在最后一个 340px 块里，必须取最后一处才能覆盖 390px 那一档。
  const narrowPage = wxss.slice(wxss.lastIndexOf("@media screen and (max-width: 340px)"));
  const wide = mediaBlock(wxss, "min-width: 430px");

  // 按钮内容高度：单行 84rpx，窄屏 76rpx；极窄屏堆叠两行并保留 18rpx 间距（.actions 的 gap）。
  const rows = [
    { name: "base", zone: cssBlock(wxss, ".home-action-zone"), page: cssBlock(wxss, ".home-page"), content: 84 },
    { name: "390", zone: cssBlock(compact, ".home-action-zone"), page: cssBlock(compact, ".home-page"), content: 76 },
    { name: "340", zone: cssBlock(narrowZone, ".home-action-zone"), page: cssBlock(narrowPage, ".home-page"), content: (76 * 2) + 18 },
    { name: "430", zone: cssBlock(wide, ".home-action-zone"), page: cssBlock(wide, ".home-page"), content: 84 },
  ];

  for (const row of rows) {
    const padding = paddingParts(row.zone);
    const barHeight = Math.max(valueOf(row.zone, "min-height"), padding.top + padding.bottom + row.content);
    const reserved = valueOf(row.page, "padding-bottom");
    assert.ok(reserved >= barHeight, `${row.name}: 预留 ${reserved}rpx < 操作栏 ${barHeight}rpx`);
  }
});

test("home hero divider follows content instead of a fixed offset", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  // 标题上方的“今日修行”装饰标签已移除，首屏省下一行。
  assert.doesNotMatch(wxml, /class="eyebrow"/);
  assert.doesNotMatch(wxss, /\.eyebrow\s*{/);
  // 分隔线改成随内容走的边框，不再用写死 top 的伪元素，内容变化后也不会错位。
  assert.doesNotMatch(wxss, /\.cultivation-hero::after/);
  const heroTop = cssBlock(wxss, ".hero-top");
  assert.match(heroTop, /border-bottom:\s*1rpx solid/);
  assert.match(heroTop, /padding-bottom:\s*12rpx/);
  assert.match(cssBlock(wxss, ".hero-main"), /margin-top:\s*34rpx/);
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
