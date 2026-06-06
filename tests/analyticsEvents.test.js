const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const REQUIRED_EVENTS = [
  "open_home",
  "click_sync_steps",
  "sync_steps_success",
  "sync_steps_fail",
  "cultivate_success",
  "generate_share_card",
  "share_intent",
  "share_visit",
];

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

test("trackEvent cloud function whitelists the eight early product metrics events", () => {
  const source = read("cloudfunctions", "trackEvent", "index.js");
  const config = read("cloudfunctions", "trackEvent", "config.json");
  const pkg = read("cloudfunctions", "trackEvent", "package.json");

  assert.match(source, /analytics_events/);
  assert.match(source, /ALLOWED_EVENTS/);
  for (const eventName of REQUIRED_EVENTS) {
    assert.match(source, new RegExp(`"${eventName}"`));
  }
  for (const forbiddenField of ["unionid", "phone", "mobile", "encryptedData", "iv"]) {
    assert.doesNotMatch(source, new RegExp(`["']${forbiddenField}["']`));
  }
  assert.doesNotThrow(() => JSON.parse(config));
  assert.equal(JSON.parse(pkg).dependencies["wx-server-sdk"], "~2.6.3");
});

test("frontend analytics helper sends event name and small metadata through one cloud function", () => {
  const source = read("miniprogram", "utils", "analytics.js");

  assert.match(source, /function trackEvent/);
  assert.match(source, /name:\s*"trackEvent"/);
  assert.match(source, /eventName/);
  assert.match(source, /metadata/);
  assert.match(source, /catch/);
});

test("home page records authorization funnel and share visits", () => {
  const source = read("miniprogram", "pages", "index", "index.js");

  for (const eventName of [
    "open_home",
    "share_visit",
    "click_sync_steps",
    "sync_steps_success",
    "sync_steps_fail",
    "cultivate_success",
  ]) {
    assert.match(source, new RegExp(`trackEvent\\("${eventName}"`));
  }
  assert.match(source, /fromShare/);
  assert.match(source, /shareSource/);
});

test("share card records generation and share intent with restrained share copy", () => {
  const js = read("miniprogram", "pages", "share", "share.js");
  const shareUtil = read("miniprogram", "utils", "share.js");
  const wxml = read("miniprogram", "pages", "share", "share.wxml");
  const generateShareBlock = js.match(/trackEvent\("generate_share_card", \{([\s\S]*?)\}, "pages\/share\/share"\)/);

  assert.match(js, /trackEvent\("generate_share_card"/);
  assert.match(js, /trackEvent\("share_intent"/);
  assert.match(js, /buildAppMessageShare\("card",\s*this\.data\.shareCoverImage \|\| SHARE_COVER_IMAGE\)/);
  assert.match(js, /const DEFAULT_CARD = \{/);
  assert.match(js, /const card = \{/);
  assert.match(js, /\.\.\.DEFAULT_CARD/);
  assert.ok(generateShareBlock, "generate_share_card metadata block should be present");
  assert.match(generateShareBlock[1], /Number\(card\.rawSteps\)/);
  assert.doesNotMatch(generateShareBlock[1], /this\.data\.card/);
  assert.match(js, /onShareAppMessage/);
  assert.match(shareUtil, /fromShare=1/);
  assert.match(shareUtil, /shareSource=\$\{source\}/);
  assert.match(js, /shareSource:\s*"card"/);
  assert.match(wxml, /open-type="share"/);
  assert.match(wxml, /分享步数卡/);
  assert.match(shareUtil, /今日步数，炼成修为/);
});
