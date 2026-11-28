const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

const indexJs = read("miniprogram", "pages", "index", "index.js");
const settingsJs = read("miniprogram", "pages", "settings", "settings.js");

test("home authorization starts independently of profile loading", () => {
  assert.match(indexJs, /const HOME_AUTO_SYNC_STATE_KEY = "homeAutoSyncState"/);
  assert.match(indexJs, /const authorizationTask = this\.refreshWeRunAuthorization\(\);\s*this\.loadProfile\(\);/);
  assert.doesNotMatch(indexJs.slice(indexJs.indexOf("async onShow()"), indexJs.indexOf("onHide()")), /await this\.profileLoadTask/);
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
  assert.match(indexJs, /if \(shouldShowToast && !recovered && currentSteps > 0\) \{[\s\S]*wx\.showToast/);
  assert.match(indexJs, /handleSyncError\(err, \{[\s\S]*showModal:\s*options\.showErrorModal !== false/);
  assert.match(indexJs, /handleSyncError\(err, options = \{\}\)/);
  assert.match(indexJs, /if \(options\.showModal === false\) \{/);
});

test("clearing local data clears both current and legacy auto-sync markers", () => {
  assert.match(settingsJs, /"homeAutoSyncAttemptDate"/);
  assert.match(settingsJs, /"homeAutoSyncState"/);
});
