const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

const logsJs = read("miniprogram", "pages", "logs", "logs.js");
const logsWxml = read("miniprogram", "pages", "logs", "logs.wxml");
const realmJs = read("miniprogram", "pages", "realm", "realm.js");
const settingsJs = read("miniprogram", "pages", "settings", "settings.js");
const shareJs = read("miniprogram", "pages", "share", "share.js");
const indexJs = read("miniprogram", "pages", "index", "index.js");

test("recent logs restore a same-day snapshot before cloud refresh", () => {
  assert.match(logsJs, /const RECENT_LOGS_CACHE_KEY = "recentLogsSnapshot"/);
  assert.match(logsJs, /restoreCachedLogs\(\)/);
  assert.match(logsJs, /wx\.getStorageSync\(RECENT_LOGS_CACHE_KEY\)/);
  assert.match(logsJs, /wx\.setStorageSync\(RECENT_LOGS_CACHE_KEY/);
  assert.match(logsJs, /snapshot\.date !== todayKey\(\)/);
  assert.match(logsJs, /showLoadingLogs:\s*!this\.data\.hasLogs/);
  assert.match(logsWxml, /showLoadingLogs/);
  assert.doesNotMatch(logsWxml, /loading && !hasLogs/);
});

test("realm page restores cached profile views before getProfile returns", () => {
  assert.match(realmJs, /const REALM_PROFILE_CACHE_KEY = "realmProfileSnapshot"/);
  assert.match(realmJs, /restoreCachedProfile\(\)/);
  assert.match(realmJs, /wx\.getStorageSync\(REALM_PROFILE_CACHE_KEY\)/);
  assert.match(realmJs, /wx\.setStorageSync\(REALM_PROFILE_CACHE_KEY/);
  assert.match(realmJs, /buildProfileView\(profile\)/);
});

test("static or already-local pages do not need another cloud cache layer", () => {
  assert.match(indexJs, /const HOME_PROFILE_CACHE_KEY = "homeProfileSnapshot"/);
  assert.match(shareJs, /wx\.getStorageSync\("todayCultivation"\)/);
  assert.doesNotMatch(shareJs, /wx\.cloud\.callFunction/);
});

test("clear local data removes all front-end snapshots", () => {
  for (const key of [
    "todayCultivation",
    "homeProfileSnapshot",
    "homeAutoSyncAttemptDate",
    "recentLogsSnapshot",
    "realmProfileSnapshot",
  ]) {
    assert.match(settingsJs, new RegExp(`"${key}"`));
  }
});
