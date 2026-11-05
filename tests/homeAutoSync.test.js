const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

const indexJs = read("miniprogram", "pages", "index", "index.js");
const settingsJs = read("miniprogram", "pages", "settings", "settings.js");

test("home page automatically tries one sync per day after loading the profile", () => {
  assert.match(indexJs, /const HOME_AUTO_SYNC_ATTEMPT_KEY = "homeAutoSyncAttemptDate"/);
  assert.match(indexJs, /async onShow\(\)\s*\{[\s\S]*this\.profileLoadTask = this\.loadProfile\(\);[\s\S]*await this\.profileLoadTask;[\s\S]*setTimeout[\s\S]*tryAutoSyncOnOpen/);
  assert.match(indexJs, /tryAutoSyncOnOpen\(\)\s*{[\s\S]*wx\.getStorageSync\(HOME_AUTO_SYNC_ATTEMPT_KEY\)[\s\S]*lastAttemptDate === this\.data\.today[\s\S]*wx\.setStorageSync\(HOME_AUTO_SYNC_ATTEMPT_KEY,\s*this\.data\.today\)[\s\S]*syncAndCultivate\(\{[\s\S]*syncSource:\s*"auto"[\s\S]*showLoading:\s*false[\s\S]*showToast:\s*false[\s\S]*showErrorModal:\s*false/);
});

test("auto sync reuses the manual sync flow without recording a manual tap", () => {
  assert.match(indexJs, /async syncAndCultivate\(options = \{\}\)/);
  assert.match(indexJs, /const syncSource = options\.syncSource \|\| "manual"/);
  assert.match(indexJs, /const isManualSync = syncSource === "manual"/);
  assert.match(indexJs, /if \(isManualSync\) \{\s*trackEvent\("click_sync_steps"/);
  assert.match(indexJs, /trackEvent\("sync_steps_success", \{[\s\S]*syncSource/);
  assert.match(indexJs, /trackEvent\("cultivate_success", \{[\s\S]*syncSource/);
  assert.match(indexJs, /trackEvent\("sync_steps_fail", \{[\s\S]*syncSource/);
});

test("auto sync suppresses passive loading, toast and error modals", () => {
  assert.match(indexJs, /const shouldShowLoading = options\.showLoading !== false/);
  assert.match(indexJs, /const shouldShowToast = options\.showToast !== false/);
  assert.match(indexJs, /if \(shouldShowLoading\) \{\s*wx\.showLoading/);
  assert.match(indexJs, /if \(shouldShowToast\) \{[\s\S]*wx\.showToast/);
  assert.match(indexJs, /handleSyncError\(err, \{[\s\S]*showModal:\s*options\.showErrorModal !== false/);
  assert.match(indexJs, /handleSyncError\(err, options = \{\}\)/);
  assert.match(indexJs, /if \(options\.showModal === false\) \{/);
});

test("clearing local data also clears the daily auto-sync attempt marker", () => {
  assert.match(settingsJs, /"homeAutoSyncAttemptDate"/);
});
