const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const indexJs = fs.readFileSync(path.join(__dirname, "..", "miniprogram", "pages", "index", "index.js"), "utf8");
const indexWxml = fs.readFileSync(path.join(__dirname, "..", "miniprogram", "pages", "index", "index.wxml"), "utf8");

test("home page does not render zero-valued defaults before profile data is loaded", () => {
  assert.match(indexJs, /validStepsDisplay:\s*"--"/);
  assert.match(indexJs, /qiGainedDisplay:\s*"--"/);
  assert.match(indexWxml, /\{\{validStepsDisplay\}\}/);
  assert.match(indexWxml, /\{\{qiGainedDisplay\}\}/);
  assert.doesNotMatch(indexWxml, /<view class="steps-value">\{\{validSteps\}\}<\/view>/);
  assert.doesNotMatch(indexJs, /profileLoaded/);
});

test("home page restores same-day cached profile before cloud refresh", () => {
  assert.match(indexJs, /HOME_PROFILE_CACHE_KEY/);
  assert.match(indexJs, /restoreCachedProfile\s*\(/);
  assert.match(indexJs, /wx\.getStorageSync\(HOME_PROFILE_CACHE_KEY\)/);
  assert.match(indexJs, /wx\.setStorageSync\(HOME_PROFILE_CACHE_KEY/);
  assert.match(indexJs, /snapshot\.date\s*!==\s*this\.data\.today/);
});
