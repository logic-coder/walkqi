const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createRequire } = require("node:module");
const { buildQiBreakdown } = require("../miniprogram/utils/qiBreakdown");

const autoSyncKey = "homeAutoSyncAttemptDate";
const profile = {
  totalQi: 991342,
  streakDays: 7,
  maxStreakDays: 47,
  todayRecord: {
    rawSteps: 5089, validSteps: 5089, qiGained: 6842,
    baseQi: 5089, rareBonusQi: 253, normalTechniqueRewardQi: 1500,
  },
};

function createPage(pageName = "index", permission) {
  const storage = new Map();
  const calls = { weRun: 0, cloud: [], modals: [], toasts: [], loading: [], events: [] };
  const timers = new Map();
  let nextTimer = 0;
  const wx = {
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value),
    getSetting: ({ success }) => success({ authSetting: { "scope.werun": permission } }),
    getWeRunData: ({ success }) => { calls.weRun += 1; success({ cloudID: "test-cloud-id" }); },
    showModal: (options) => calls.modals.push(options),
    showToast: (options) => calls.toasts.push(options),
    showLoading: (options) => calls.loading.push(options),
    hideLoading: () => {},
    cloud: {
      CloudID: (id) => id,
      callFunction: async ({ name, data }) => {
        calls.cloud.push({ name, data });
        if (name === "syncWeRunData") return { result: { success: true, rawSteps: 5089 } };
        return { result: { success: true, data: profile, deltaQi: 6842 } };
      },
    },
  };
  const file = path.join(__dirname, "..", "miniprogram", "pages", pageName, `${pageName}.js`);
  const realRequire = createRequire(file);
  let page;
  vm.runInNewContext(fs.readFileSync(file, "utf8"), {
    wx,
    getApp: () => ({ globalData: { env: "test-env" } }),
    Page: (config) => { page = config; },
    require: (id) => id === "../../utils/analytics"
      ? { trackEvent: (...args) => calls.events.push(args) }
      : realRequire(id),
    console: { error: () => {} },
    setTimeout: (fn) => { timers.set(++nextTimer, fn); return nextTimer; },
    clearTimeout: (id) => timers.delete(id),
  }, { filename: file });
  page.setData = (patch) => Object.assign(page.data, patch);
  page.setData({ cloudReady: true, cloudNotReady: false, syncDisabled: false });
  if (page.setToday) page.setToday();
  return { page, wx, storage, calls, timers };
}

for (const permission of [undefined, false]) {
  test(`auto sync silently skips ${permission === false ? "denied" : "unrequested"} permission`, async () => {
    const { page, storage, calls } = createPage("index", permission);
    await page.tryAutoSyncOnOpen();
    assert.equal(calls.weRun, 0);
    assert.equal(calls.cloud.length, 0);
    assert.equal(calls.modals.length, 0);
    assert.equal(calls.toasts.length, 0);
    assert.equal(calls.events.length, 0);
    assert.equal(storage.has(autoSyncKey), false);
    assert.equal(page.data.needsWeRunAuth, true);
    assert.equal(page.data.weRunAuthDenied, permission === false);
  });
}

test("authorized auto sync settles only once a day without passive feedback", async () => {
  const { page, storage, calls } = createPage("index", true);
  await page.tryAutoSyncOnOpen();
  await page.tryAutoSyncOnOpen();
  assert.equal(calls.weRun, 1);
  assert.deepEqual(calls.cloud.map(({ name }) => name), ["syncWeRunData", "cultivateToday"]);
  assert.equal(storage.get(autoSyncKey), page.data.today);
  assert.equal(page.data.needsWeRunAuth, false);
  assert.equal(calls.modals.length + calls.toasts.length + calls.loading.length, 0);
  assert.equal(calls.events.some(([event]) => event === "click_sync_steps"), false);
  assert.equal(page.data.showSyncResultPanel, false);
});

test("permission revocation is visible even if today's auto attempt was already recorded", async () => {
  const { page, storage, calls } = createPage("index", false);
  storage.set(autoSyncKey, page.data.today);
  await page.tryAutoSyncOnOpen();
  assert.equal(page.data.weRunAuthDenied, true);
  assert.equal(calls.weRun, 0);
});

test("a failed permission query quietly skips auto sync without claiming denial", async () => {
  const { page, wx, calls, storage } = createPage();
  wx.getSetting = ({ fail }) => fail({ errMsg: "getSetting:fail" });
  await page.tryAutoSyncOnOpen();
  assert.equal(calls.weRun + calls.modals.length, 0);
  assert.equal(page.data.weRunAuthDenied, false);
  assert.equal(storage.has(autoSyncKey), false);
});

test("manual first sync authorizes, settles and persists the correct reward breakdown", async () => {
  const { page, calls, storage } = createPage();
  await page.syncAndCultivate();
  assert.equal(calls.weRun, 1);
  assert.equal(page.data.needsWeRunAuth, false);
  assert.equal(page.data.qiGained, 6842);
  assert.equal(page.data.totalQiDisplay, "99.1万");
  assert.equal(page.data.streakDays, 7);
  assert.equal(page.data.maxStreakDays, 47);
  assert.equal(storage.get(autoSyncKey), page.data.today);
  assert.deepEqual(page.data.qiBreakdown, buildQiBreakdown(profile.todayRecord));
  assert.deepEqual(storage.get("homeProfileSnapshot").data.qiBreakdown, page.data.qiBreakdown);
  assert.equal(storage.get("todayCultivation").qiGained, 6842);
  assert.equal(calls.events.filter(([event]) => event === "click_sync_steps").length, 1);
  assert.equal(page.data.loading, false);
  assert.equal(page.data.syncDisabled, false);
});

test("denied manual permission shows a recovery entry and can sync after settings grant", async () => {
  const { page, wx, calls, storage } = createPage();
  const grantedWeRun = wx.getWeRunData;
  wx.getWeRunData = ({ fail }) => fail({ errMsg: "getWeRunData:fail auth deny" });
  await page.syncAndCultivate();
  assert.equal(page.data.weRunAuthDenied, true);
  assert.equal(calls.cloud.length, 0);
  assert.equal(storage.has(autoSyncKey), false);
  assert.equal(calls.modals[0].title, "需要微信运动授权");
  wx.getWeRunData = grantedWeRun;
  await page.onWeRunSettingsChanged({ detail: { authSetting: { "scope.werun": true } } });
  assert.equal(calls.weRun, 1);
  assert.equal(calls.cloud.length, 2);
  assert.equal(page.data.weRunAuthDenied, false);
});

test("returning from settings without permission does not sync or loop a prompt", async () => {
  const { page, calls } = createPage();
  await page.onWeRunSettingsChanged({ detail: {} });
  await page.onWeRunSettingsChanged({ detail: { authSetting: { "scope.werun": false } } });
  assert.equal(calls.weRun + calls.modals.length + calls.cloud.length, 0);
  assert.equal(page.data.weRunAuthDenied, true);
});

test("settings authorization waits for the returning home profile before syncing", async () => {
  const { page, wx, calls } = createPage();
  let finishProfile;
  const callFunction = wx.cloud.callFunction;
  wx.cloud.callFunction = (request) => request.name === "getProfile"
    ? new Promise((resolve) => { finishProfile = () => resolve({ result: { success: true, data: profile } }); })
    : callFunction(request);
  const showing = page.onShow();
  const restoring = page.onWeRunSettingsChanged({ detail: { authSetting: { "scope.werun": true } } });
  assert.equal(page.data.loading, true);
  assert.equal(calls.weRun, 0);
  finishProfile();
  await showing;
  await restoring;
  assert.equal(calls.weRun, 1);
  assert.equal(page.data.loading, false);
  page.onHide();
});

test("authorization lost between auto check and read stays silent and updates the recovery entry", async () => {
  const { page, wx, calls } = createPage("index", true);
  wx.getWeRunData = ({ fail }) => fail({ errMsg: "getWeRunData:fail auth denied" });
  await page.tryAutoSyncOnOpen();
  assert.equal(page.data.weRunAuthDenied, true);
  assert.equal(calls.cloud.length + calls.modals.length + calls.toasts.length, 0);
});

test("generic data failures are not classified as permission denial or shown verbatim", async () => {
  const { page, wx, calls } = createPage();
  wx.getWeRunData = ({ fail }) => fail({ errMsg: "getWeRunData:fail No one promise resolved" });
  await page.syncAndCultivate();
  assert.equal(page.data.weRunAuthDenied, false);
  assert.equal(calls.modals[0].title, "同步失败");
  assert.equal(calls.modals[0].content, "暂未读取到微信运动步数，请稍后重试。");
});

test("missing cloudID does not expose developer diagnostics or call settlement", async () => {
  const { page, wx, calls } = createPage();
  wx.getWeRunData = ({ success }) => success({ encryptedData: "not-a-cloud-id" });
  await page.syncAndCultivate();
  assert.equal(calls.cloud.length, 0);
  assert.equal(page.data.weRunAuthDenied, false);
  assert.equal(calls.modals[0].content, "暂未读取到微信运动步数，请稍后重试。");
});

test("legacy cloud diagnostic errors are masked before showing to the user", async () => {
  const { page, wx, calls } = createPage();
  wx.cloud.callFunction = async () => ({ result: { success: false, errMsg: "请重新部署 syncWeRunData。数据结构：secret" } });
  await page.syncAndCultivate();
  assert.equal(calls.modals[0].content, "暂时无法同步步数，请稍后重试。");
  assert.equal(page.data.weRunAuthDenied, false);
});

test("stale passive permission queries cannot override a completed manual sync", async () => {
  const { page, wx, calls } = createPage();
  let finishSetting;
  wx.getSetting = ({ success }) => { finishSetting = success; };
  const passive = page.tryAutoSyncOnOpen();
  await page.syncAndCultivate();
  finishSetting({ authSetting: { "scope.werun": false } });
  await passive;
  assert.equal(page.data.weRunAuthDenied, false);
  assert.equal(calls.weRun, 1);
});

test("leaving home during a permission query prevents automatic data access", async () => {
  const { page, wx, calls, storage } = createPage("index", true);
  let finishSetting;
  wx.getSetting = ({ success }) => { finishSetting = success; };
  const passive = page.tryAutoSyncOnOpen();
  page.onHide();
  finishSetting({ authSetting: { "scope.werun": true } });
  await passive;
  assert.equal(calls.weRun, 0);
  assert.equal(storage.has(autoSyncKey), false);
});

test("reward breakdown uses actual qi components, including bonuses and no streak attribution", () => {
  assert.deepEqual(buildQiBreakdown(profile.todayRecord), [
    { key: "baseQi", label: "基础", value: 5089 },
    { key: "rareBonusQi", label: "功法加成", value: 253 },
    { key: "normalTechniqueRewardQi", label: "修成奖励", value: 1500 },
  ]);
  const record = { rawSteps: 20000, baseQi: 10000, rareBonusQi: 500, smallCycleRewardQi: 2000, encounterQi: 300, qiGained: 12800 };
  assert.equal(buildQiBreakdown(record)[0].value, 10000);
  assert.equal(buildQiBreakdown(record).reduce((sum, item) => sum + item.value, 0), 12800);
});

test("missing, corrupt or inconsistent qi components are not fabricated", () => {
  for (const record of [
    {}, { qiGained: 0, baseQi: 0 }, { qiGained: 6842 },
    { qiGained: 6842, baseQi: 5089 },
    { qiGained: 100, baseQi: 100, rareBonusQi: -1 },
    { qiGained: 100, baseQi: "bad" },
  ]) assert.deepEqual(buildQiBreakdown(record), []);
  assert.deepEqual(buildQiBreakdown({ qiGained: 100, baseQi: 100 }), [{ key: "baseQi", label: "基础", value: 100 }]);
});

test("log dates are short and nonduplicated without altering the source date", () => {
  const { page, storage } = createPage("logs");
  page.applyLogs([
    { date: "2026-11-05", dateLabel: "今天" },
    { date: "2026-11-04", dateLabel: "昨天" },
    { date: "2026-11-03", dateLabel: "11-03" },
    { date: "2025-12-31" },
    {},
  ]);
  const dates = Array.from(page.data.logs, ({ displayDateLabel, displayShortDate }) => [displayDateLabel, displayShortDate]);
  assert.deepEqual(dates, [["今天", "11/05"], ["昨天", "11/04"], ["11/03", ""], ["12/31", ""], ["--", ""]]);
  assert.equal(page.data.logs[0].date, "2026-11-05");
  const snapshot = storage.get("recentLogsSnapshot");
  snapshot.data.logs[0].displayDateLabel = "2026-11-05";
  page.restoreCachedLogs();
  assert.equal(page.data.logs[0].displayDateLabel, "今天");
  assert.equal(page.data.logs[0].displayShortDate, "11/05");
});

test("syncWeRunData keeps successful parsing while returning only user-safe failures", async () => {
  const file = path.join(__dirname, "..", "cloudfunctions", "syncWeRunData", "index.js");
  const exported = {};
  vm.runInNewContext(fs.readFileSync(file, "utf8"), {
    exports: exported,
    require: () => ({ init: () => {}, DYNAMIC_CURRENT_ENV: "test" }),
    console: { error: () => {} },
  }, { filename: file });
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const timestamp = Date.parse(`${today}T12:00:00+08:00`) / 1000;
  const good = await exported.main({ weRunData: { data: { stepInfoList: [{ timestamp, step: 5089 }] } } });
  assert.equal(good.success, true);
  assert.equal(good.rawSteps, 5089);
  assert.equal(good.date, today);
  const missing = await exported.main({ weRunData: { data: {} } });
  assert.equal(missing.errMsg, "暂未读取到微信运动步数，请稍后重试。");
  const yesterday = await exported.main({ stepInfoList: [{ timestamp: timestamp - 86400, step: 2 }] });
  assert.equal(yesterday.errMsg, "微信运动数据中没有今日步数，请稍后重试。");
  const invalid = await exported.main({ stepInfoList: [{ timestamp: "invalid", step: 2 }] });
  assert.equal(invalid.errMsg, "暂未读取到微信运动步数，请稍后重试。");
});
