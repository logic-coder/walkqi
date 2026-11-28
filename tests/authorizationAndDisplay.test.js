const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createRequire } = require("node:module");
const { buildQiBreakdown } = require("../miniprogram/utils/qiBreakdown");

const autoSyncKey = "homeAutoSyncState";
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
  let now = Date.now();
  class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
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
    Date: TestDate,
    setTimeout: (fn) => { timers.set(++nextTimer, fn); return nextTimer; },
    clearTimeout: (id) => timers.delete(id),
  }, { filename: file });
  page.setData = (patch) => Object.assign(page.data, patch);
  page.setData({ cloudReady: true, cloudNotReady: false, syncDisabled: false });
  if (page.setToday) page.setToday();
  return { page, wx, storage, calls, timers, advanceClock: (ms) => { now += ms; } };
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
  assert.equal(storage.get(autoSyncKey).date, page.data.today);
  assert.equal(storage.get(autoSyncKey).completed, true);
  assert.equal(page.data.needsWeRunAuth, false);
  assert.equal(calls.modals.length + calls.toasts.length + calls.loading.length, 0);
  assert.equal(calls.events.some(([event]) => event === "click_sync_steps"), false);
  assert.equal(page.data.showSyncResultPanel, false);
});

test("permission revocation is visible even if today's auto attempt was already recorded", async () => {
  const { page, storage, calls } = createPage("index", false);
  storage.set(autoSyncKey, { date: page.data.today, completed: true });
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
  assert.equal(storage.get(autoSyncKey).date, page.data.today);
  assert.equal(storage.get(autoSyncKey).completed, true);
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
  assert.equal(calls.modals.length, 0);
  assert.equal(calls.toasts.length, 0);
  assert.equal(page.data.authGuideDetail, "可先浏览，随时开启");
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

test("settings authorization reads steps immediately but waits for profile creation before settlement", async () => {
  const { page, wx, calls } = createPage();
  let finishProfile;
  const callFunction = wx.cloud.callFunction;
  wx.cloud.callFunction = (request) => request.name === "getProfile"
    ? new Promise((resolve) => { finishProfile = () => resolve({ result: { success: true, data: {} } }); })
    : callFunction(request);
  const showing = page.onShow();
  const restoring = page.onWeRunSettingsChanged({ detail: { authSetting: { "scope.werun": true } } });
  assert.equal(page.data.loading, true);
  assert.equal(calls.weRun, 1);
  await showing;
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
  assert.equal(calls.cloud.some(({ name }) => name === "cultivateToday"), false);
  finishProfile();
  await restoring;
  assert.equal(calls.weRun, 1);
  assert.equal(page.data.totalQi, 991342);
  assert.equal(page.data.validSteps, 5089);
  assert.equal(page.data.loading, false);
  page.onHide();
});

test("first-visit permission guide and authorization button do not wait for profile loading", async () => {
  const { page, wx, calls } = createPage();
  let finishProfile;
  const cloud = wx.cloud.callFunction;
  wx.cloud.callFunction = (request) => request.name === "getProfile"
    ? new Promise((resolve) => { finishProfile = () => resolve({ result: { success: true, data: {} } }); })
    : cloud(request);
  await page.onShow();
  assert.equal(page.data.needsWeRunAuth, true);
  assert.equal(page.data.syncDisabled, false);
  assert.equal(page.data.loading, false);
  assert.equal(page.data.stepsPending, true);
  assert.equal(page.data.shareDisabled, true);
  const syncing = page.syncAndCultivate();
  assert.equal(calls.weRun, 1);
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
  assert.equal(calls.cloud.some(({ name }) => name === "cultivateToday"), false);
  finishProfile();
  await syncing;
  assert.equal(page.data.qiGained, 6842);
  page.onHide();
});

test("failed profile initialization does not race cultivation or mark the day complete", async () => {
  const { page, wx, calls } = createPage();
  let rejectProfile;
  const cloud = wx.cloud.callFunction;
  wx.cloud.callFunction = (request) => request.name === "getProfile"
    ? new Promise((resolve, reject) => { rejectProfile = reject; }) : cloud(request);
  const refreshing = page.loadProfile();
  const syncing = page.syncAndCultivate();
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
  rejectProfile(new Error("profile timeout"));
  await refreshing;
  await syncing;
  assert.equal(calls.toasts.filter(({ icon }) => icon === "none").length, 0);
  assert.equal(calls.cloud.some(({ name }) => name === "cultivateToday"), false);
  assert.equal(calls.modals[0].content, "暂时无法读取修行状态，请稍后重试。");
  assert.equal(page.getAutoSyncState().completed, false);
});

test("concurrent profile refreshes reuse a single request to avoid duplicate initialization", async () => {
  const { page, wx } = createPage();
  const replies = [];
  wx.cloud.callFunction = () => new Promise((resolve) => replies.push(resolve));
  const older = page.loadProfile();
  const newer = page.loadProfile();
  assert.equal(older, newer);
  assert.equal(replies.length, 1);
  replies[0]({ result: { success: true, data: profile } });
  await older;
  await newer;
  assert.equal(page.data.totalQi, 991342);
});

test("missing today's record is pending, not a confirmed zero, including legacy snapshots", () => {
  const { page, storage, wx } = createPage();
  page.applyProfile({ totalQi: 1000 });
  assert.equal(page.data.stepsPending, true);
  assert.equal(page.data.validStepsDisplay, "--");
  assert.equal(page.data.shareDisabled, true);
  wx.navigateTo = () => assert.fail("pending steps must not produce a card");
  page.goShare();
  assert.equal(storage.has("todayCultivation"), false);
  storage.set("homeProfileSnapshot", { date: page.data.today, data: { rawSteps: 0, validStepsDisplay: "0" } });
  page.restoreCachedProfile();
  assert.equal(page.data.stepsPending, true);
  storage.set("homeProfileSnapshot", { date: page.data.today, data: { rawSteps: 500, validStepsDisplay: "500" } });
  page.restoreCachedProfile();
  assert.equal(page.data.stepsPending, false);
  assert.equal(page.data.shareDisabled, false);
});

test("authorized zero steps still check recovery without creating a daily completion", async () => {
  const { page, wx, calls, storage } = createPage();
  page.applyProfile({ totalQi: 2000, streakDays: 3 });
  const before = { totalQi: page.data.totalQi, streakDays: page.data.streakDays };
  wx.cloud.callFunction = async (request) => {
    calls.cloud.push(request);
    return { result: request.name === "syncWeRunData" ? { success: true, rawSteps: 0 }
      : { success: true, rawSteps: 0, data: { totalQi: 2000, streakDays: 3 } } };
  };
  await page.syncAndCultivate();
  assert.equal(page.data.stepsPending, false);
  assert.equal(page.data.validStepsDisplay, "0");
  assert.equal(page.data.zeroStepsNotice, "已授权，今日暂无可炼化步数");
  assert.equal(page.data.totalQi, before.totalQi);
  assert.equal(page.data.streakDays, before.streakDays);
  assert.equal(calls.cloud.some(({ name }) => name === "cultivateToday"), true);
  assert.equal(calls.modals.length + calls.toasts.length, 0);
  assert.equal(storage.get(autoSyncKey).completed, false);
  assert.equal(calls.events.some(([event]) => event === "sync_steps_fail"), false);
  page.applyProfile({ totalQi: 2000, streakDays: 3 });
  assert.equal(page.data.stepsPending, false);
  assert.equal(page.data.validStepsDisplay, "0");
  page.setWeRunAuthorization(false);
  assert.equal(page.data.zeroStepsNotice, "");
});

test("a later zero reading does not erase already cultivated steps or qi", async () => {
  const { page, wx, calls } = createPage();
  page.applyProfile(profile);
  wx.cloud.callFunction = async () => ({ result: { success: true, rawSteps: 0, data: profile } });
  await page.syncAndCultivate();
  assert.equal(page.data.validSteps, 5089);
  assert.equal(page.data.qiGained, 6842);
  assert.equal(page.data.zeroStepsNotice, "暂未读到新的步数，已保留今日记录");
  assert.equal(calls.modals.length, 0);
});

test("malformed step responses are not presented as successful zero readings", async () => {
  for (const rawSteps of [undefined, null, "", -1, NaN, 1.5]) {
    const { page, wx, calls } = createPage();
    wx.cloud.callFunction = async () => ({ result: { success: true, rawSteps } });
    await page.syncAndCultivate();
    assert.equal(page.data.stepsPending, true);
    assert.equal(page.data.zeroStepsNotice, "");
    assert.equal(calls.modals.length, 1);
  }
});

test("transient auto failures respect cooldown and a daily three-attempt cap", async () => {
  const { page, wx, calls, storage, advanceClock, timers } = createPage("index", true);
  let reads = 0;
  wx.getWeRunData = ({ fail }) => { reads += 1; fail({ errMsg: "getWeRunData:fail network error" }); };
  await page.tryAutoSyncOnOpen();
  await page.tryAutoSyncOnOpen();
  advanceClock(5 * 60000 - 1);
  await page.tryAutoSyncOnOpen();
  assert.equal(reads, 1);
  advanceClock(1);
  await page.tryAutoSyncOnOpen();
  assert.equal(reads, 2);
  advanceClock(5 * 60000);
  await page.tryAutoSyncOnOpen();
  advanceClock(5 * 60000);
  await page.tryAutoSyncOnOpen();
  assert.equal(reads, 3);
  assert.equal(storage.get(autoSyncKey).attempts, 3);
  assert.equal(storage.get(autoSyncKey).completed, false);
  assert.equal(calls.modals.length + calls.toasts.length, 0);
  assert.equal(timers.size, 0, "retries must not schedule background polling");
});

test("manual retry bypasses the auto cap and successful retry prevents more automatic reads", async () => {
  const { page, wx, calls, storage } = createPage("index", true);
  storage.set(autoSyncKey, { date: page.data.today, attempts: 3, lastAttemptAt: Date.now(), completed: false });
  await page.tryAutoSyncOnOpen();
  assert.equal(calls.weRun, 0);
  await page.syncAndCultivate();
  assert.equal(calls.weRun, 1);
  assert.equal(storage.get(autoSyncKey).completed, true);
  await page.tryAutoSyncOnOpen();
  assert.equal(calls.weRun, 1);
});

test("zero-step auto reads remain eligible for a later retry with positive steps", async () => {
  const { page, wx, calls, storage, advanceClock } = createPage("index", true);
  const cloud = wx.cloud.callFunction;
  wx.cloud.callFunction = async () => ({ result: { success: true, rawSteps: 0, data: { totalQi: 0 } } });
  await page.tryAutoSyncOnOpen();
  assert.equal(storage.get(autoSyncKey).completed, false);
  assert.equal(page.data.zeroStepsNotice, "已授权，今日暂无可炼化步数");
  advanceClock(5 * 60000);
  wx.cloud.callFunction = cloud;
  await page.tryAutoSyncOnOpen();
  assert.equal(calls.weRun, 2);
  assert.equal(storage.get(autoSyncKey).completed, true);
  assert.equal(page.data.zeroStepsNotice, "");
  assert.equal(page.data.qiGained, 6842);
});

test("a new day resets auto limits and does not retain yesterday's steps on a zero reading", async () => {
  const { page, wx, storage, advanceClock } = createPage("index", true);
  page.applyProfile(profile);
  const yesterday = page.data.today;
  storage.set(autoSyncKey, { date: yesterday, attempts: 3, completed: true });
  advanceClock(24 * 60 * 60000);
  wx.cloud.callFunction = async () => ({ result: { success: true, rawSteps: 0, data: { totalQi: 991342 } } });
  await page.tryAutoSyncOnOpen();
  assert.notEqual(page.data.today, yesterday);
  assert.equal(page.data.validSteps, 0);
  assert.equal(page.data.qiGained, 0);
  assert.equal(page.data.totalQi, 991342);
  assert.equal(storage.get(autoSyncKey).attempts, 1);
  assert.equal(storage.get(autoSyncKey).completed, false);
});

test("legacy attempt-only markers cannot suppress the new retry flow", async () => {
  const { page, calls, storage } = createPage("index", true);
  storage.set("homeAutoSyncAttemptDate", page.data.today);
  await page.tryAutoSyncOnOpen();
  assert.equal(calls.weRun, 1);
  assert.equal(storage.get(autoSyncKey).completed, true);
});

test("concurrent automatic checks and repeated manual taps only settle once", async () => {
  const { page, wx, calls, storage } = createPage("index", true);
  let finishReading;
  wx.getWeRunData = ({ success }) => { calls.weRun += 1; finishReading = () => success({ cloudID: "test" }); };
  const first = page.tryAutoSyncOnOpen();
  const second = page.tryAutoSyncOnOpen();
  for (let i = 0; i < 4; i += 1) await Promise.resolve();
  assert.equal(calls.weRun, 1);
  await page.syncAndCultivate();
  assert.equal(calls.weRun, 1);
  finishReading();
  await first;
  await second;
  assert.equal(calls.cloud.filter(({ name }) => name === "cultivateToday").length, 1);
  assert.equal(storage.get(autoSyncKey).attempts, 1);
});

test("an auto check overtaken by manual sync does not consume its retry budget", async () => {
  const { page, storage, calls } = createPage("index", true);
  page.refreshWeRunAuthorization = async () => {
    page.setData({ loading: true });
    return true;
  };
  await page.tryAutoSyncOnOpen();
  assert.equal(storage.has(autoSyncKey), false);
  assert.equal(calls.weRun, 0);
});

test("a delayed profile after a zero reading cannot turn zero back into pending", async () => {
  const { page, wx } = createPage();
  let finishProfile;
  wx.cloud.callFunction = ({ name }) => name === "getProfile"
    ? new Promise((resolve) => { finishProfile = resolve; })
    : Promise.resolve({ result: { success: true, rawSteps: 0, data: { totalQi: 2000 } } });
  const refresh = page.loadProfile();
  const sync = page.syncAndCultivate();
  await Promise.resolve();
  finishProfile({ result: { success: true, data: { totalQi: 2000 } } });
  await refresh;
  await sync;
  assert.equal(page.data.stepsPending, false);
  assert.equal(page.data.validStepsDisplay, "0");
  assert.equal(page.data.zeroStepsNotice, "已授权，今日暂无可炼化步数");
  assert.equal(page.data.totalQi, 2000);
});

test("sync before initial profile uses actual qi delta, not a fictitious first-realm breakthrough", async () => {
  const { page, calls } = createPage();
  await page.syncAndCultivate();
  assert.equal(page.data.syncResultHighlight.type, "steps");
  assert.equal(page.data.showSyncResultPanel, false);
  assert.equal(calls.loading[0].title, "读取步数...");
  assert.equal(calls.loading[1].title, "炼化中...");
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

test("syncWeRunData verifies cloud credentials and rejects caller-provided step lists", async () => {
  const file = path.join(__dirname, "..", "cloudfunctions", "syncWeRunData", "index.js");
  const exported = {};
  const realRequire = createRequire(file);
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const timestamp = Date.parse(`${today}T12:00:00+08:00`) / 1000;
  let stepInfoList = [{ timestamp, step: 5089 }];
  const sdk = { init: () => {}, DYNAMIC_CURRENT_ENV: "test", getWXContext: () => ({ OPENID: "test", APPID: "app" }),
    getOpenData: async ({ list }) => ({ list: [{ cloudID: list[0], data: { stepInfoList } }] }) };
  vm.runInNewContext(fs.readFileSync(file, "utf8"), {
    exports: exported,
    require: (id) => id === "wx-server-sdk" ? sdk : realRequire(id),
    console: { error: () => {} },
  }, { filename: file });
  const good = await exported.main({ cloudID: "verified" });
  assert.equal(good.success, true);
  assert.equal(good.rawSteps, 5089);
  assert.equal(good.date, today);
  stepInfoList = [];
  const missing = await exported.main({ cloudID: "verified" });
  assert.equal(missing.errMsg, "暂未读取到微信运动步数，请稍后重试。");
  const yesterday = await exported.main({ stepInfoList: [{ timestamp: timestamp - 86400, step: 2 }] });
  assert.equal(yesterday.errCode, "CLIENT_UPDATE_REQUIRED");
  const invalid = await exported.main({ stepInfoList: [{ timestamp: "invalid", step: 2 }] });
  assert.equal(invalid.errCode, "CLIENT_UPDATE_REQUIRED");
});
