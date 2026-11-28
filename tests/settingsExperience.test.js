const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const authorization = require("../miniprogram/utils/weRunAuthorization");
const { formatChinaDate } = require("../miniprogram/utils/shared/date");

const root = path.join(__dirname, "..");
const dayMs = 24 * 60 * 60 * 1000;
const catalog = {
  prefixes: [{ id: "p0", text: "青竹" }, { id: "p1", text: "松风" }, { id: "p9", text: "玄微" }],
  suffixes: [{ id: "s0", text: "道友" }, { id: "s1", text: "行者" }, { id: "s5", text: "问道者" }],
};

function makeProfile(overrides = {}) {
  return {
    alias: "青竹道友",
    aliasSelection: { prefixId: "p0", suffixId: "s0" },
    aliasChangeAvailableAt: 0,
    aliasCatalog: catalog,
    profileVersion: 4,
    ...overrides,
  };
}

function createHarness({ profile = makeProfile(), permission = undefined, profileError = null, authorizeError = null } = {}) {
  const storage = new Map();
  const calls = { cloud: [], toasts: [], modals: [], authorization: [] };
  let currentProfile = profile;
  let currentPermission = permission;
  let now = 1_800_000_000_000;
  const wx = {
    getStorageSync: (key) => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value),
    removeStorageSync: (key) => storage.delete(key),
    getSetting: ({ success, fail }) => {
      calls.authorization.push("getSetting");
      if (permission instanceof Error) return fail(permission);
      success({ authSetting: { "scope.werun": currentPermission } });
    },
    authorize: ({ scope, success, fail }) => {
      calls.authorization.push(scope);
      if (authorizeError) return fail(authorizeError);
      currentPermission = true;
      success({});
    },
    showToast: (options) => calls.toasts.push(options),
    showModal: (options) => calls.modals.push(options),
    cloud: {
      callFunction: async ({ name, data }) => {
        calls.cloud.push({ name, data });
        if (name === "getProfile") {
          if (profileError) throw profileError;
          return { result: { success: true, data: currentProfile } };
        }
        if (name === "updateProfilePreference") {
          const prefix = catalog.prefixes.find((item) => item.id === data.prefixId);
          const suffix = catalog.suffixes.find((item) => item.id === data.suffixId);
          currentProfile = {
            ...currentProfile,
            alias: `${prefix.text}${suffix.text}`,
            aliasSelection: { prefixId: data.prefixId, suffixId: data.suffixId },
            aliasChangeAvailableAt: now + 7 * dayMs,
            profileVersion: currentProfile.profileVersion + 1,
          };
          return { result: { success: true, data: currentProfile } };
        }
        throw new Error(`Unexpected cloud function: ${name}`);
      },
    },
  };

  const settingsFile = path.join(root, "miniprogram", "pages", "settings", "settings.js");
  let page;
  const math = Object.create(Math);
  math.random = () => 0.99;
  vm.runInNewContext(fs.readFileSync(settingsFile, "utf8"), {
    wx,
    getApp: () => ({ globalData: { env: "test-env" } }),
    Page: (definition) => { page = definition; },
    require: (id) => {
      if (id === "../../utils/weRunAuthorization") return authorization;
      if (id === "../../utils/shared/date") return { formatChinaDate };
      return require(path.resolve(path.dirname(settingsFile), id));
    },
    Date: class TestDate extends Date {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    },
    Math: math,
    Promise,
  }, { filename: settingsFile });
  page.setData = (patch) => Object.assign(page.data, patch);
  page.onLoad();
  return {
    page, wx, storage, calls,
    setProfile: (value) => { currentProfile = value; },
    setPermission: (value) => { currentPermission = value; },
    setNow: (value) => { now = value; },
  };
}

test("WeRun authorization utility resolves true, false, and undefined and rejects API failures", async () => {
  for (const state of [true, false, undefined]) {
    const wxApi = { getSetting: ({ success }) => success({ authSetting: { "scope.werun": state } }) };
    assert.equal(await authorization.readWeRunAuthorization(wxApi), state);
  }
  await assert.rejects(
    authorization.readWeRunAuthorization({ getSetting: ({ fail }) => fail(new Error("settings unavailable")) }),
    /settings unavailable/,
  );
});

test("requestWeRunAuthorization asks for the WeRun scope and propagates denial", async () => {
  let requestedScope = "";
  await authorization.requestWeRunAuthorization({
    authorize: ({ scope, success }) => { requestedScope = scope; success(); },
  });
  assert.equal(requestedScope, "scope.werun");
  await assert.rejects(
    authorization.requestWeRunAuthorization({ authorize: ({ fail }) => fail(new Error("denied")) }),
    /denied/,
  );
});

test("settings show authorization states and authorize/open-setting recovery updates state", async () => {
  const harness = createHarness({ permission: undefined });
  await harness.page.onShow();
  assert.equal(harness.page.data.weRunStatus, "unrequested");
  assert.equal(harness.page.data.weRunStatusText, "未授权");
  await harness.page.authorizeWeRun();
  assert.equal(harness.page.data.weRunStatus, "authorized");
  await harness.page.onWeRunSettingsChanged({ detail: { authSetting: { "scope.werun": false } } });
  assert.equal(harness.page.data.weRunStatus, "closed");
  await harness.page.onWeRunSettingsChanged({ detail: { authSetting: { "scope.werun": true } } });
  assert.equal(harness.page.data.weRunStatusText, "已授权");
});

test("a rejected authorization request reads back the permission state instead of assuming success", async () => {
  const harness = createHarness({ permission: undefined, authorizeError: new Error("user denied") });
  await harness.page.onShow();
  await harness.page.authorizeWeRun();
  assert.equal(harness.page.data.weRunStatus, "unrequested");
  assert.deepEqual(harness.calls.authorization, ["getSetting", "scope.werun", "getSetting"]);
});

test("alias pickers preview immediately, randomize, and save identity while refreshing only local identity caches", async () => {
  const harness = createHarness();
  harness.storage.set("homeProfileSnapshot", { data: { alias: "old" } });
  harness.storage.set("realmProfileSnapshot", { data: { alias: "old" } });
  harness.storage.set("recentLogsSnapshot", { date: "today" });
  harness.storage.set("todayCultivation", { date: "today", qiGained: 80, currentRealm: "炼气一层" });
  await harness.page.onShow();

  harness.page.onPrefixChange({ detail: { value: 1 } });
  assert.equal(harness.page.data.prefixIndex, 1);
  harness.page.onPrefixChange({ detail: { value: 0 } });
  assert.equal(harness.page.data.prefixIndex, 0);
  harness.page.onSuffixChange({ detail: { value: 1 } });
  assert.equal(harness.page.data.aliasPreview, "青竹行者");
  harness.page.onPrefixChange({ detail: { value: 1 } });
  assert.equal(harness.page.data.aliasPreview, "松风行者");
  harness.page.randomAlias();
  assert.equal(harness.page.data.aliasPreview, "玄微问道者");
  await harness.page.saveAlias();

  const update = harness.calls.cloud.find(({ name }) => name === "updateProfilePreference");
  assert.deepEqual(JSON.parse(JSON.stringify(update.data)), { type: "alias", prefixId: "p9", suffixId: "s5" });
  assert.equal(harness.page.data.alias, "玄微问道者");
  assert.equal(harness.page.data.profileVersion, 5);
  assert.equal(harness.storage.has("homeProfileSnapshot"), false);
  assert.equal(harness.storage.has("realmProfileSnapshot"), false);
  assert.deepEqual(JSON.parse(JSON.stringify(harness.storage.get("todayCultivation"))), {
    date: "today", qiGained: 80, currentRealm: "炼气一层", alias: "玄微问道者", profileVersion: 5,
  });
  assert.deepEqual(harness.storage.get("recentLogsSnapshot"), { date: "today" });
});

test("same alias does not consume the cooldown and changed aliases are blocked until available", async () => {
  const now = 1_800_000_000_000;
  const harness = createHarness({ profile: makeProfile({ aliasChangeAvailableAt: now + dayMs }) });
  harness.setNow(now);
  await harness.page.onShow();
  await harness.page.saveAlias();
  assert.equal(harness.calls.cloud.filter(({ name }) => name === "updateProfilePreference").length, 0);

  harness.page.onSuffixChange({ detail: { value: 1 } });
  await harness.page.saveAlias();
  assert.equal(harness.calls.cloud.filter(({ name }) => name === "updateProfilePreference").length, 0);
  assert.match(harness.calls.toasts.at(-1).title, /可于/);
});

test("first visit previews the current alias instead of defaulting to the first catalog entry", async () => {
  // 云端首次下发没有 aliasSelection，道号来自匿名生成器（远山道友）。
  const harness = createHarness({
    profile: makeProfile({ alias: "松风行者", aliasSelection: null, profileVersion: 2 }),
  });
  await harness.page.onShow();
  assert.equal(harness.page.data.aliasDisplay, "松风行者");
  assert.equal(harness.page.data.aliasPreview, "松风行者");
  assert.equal(harness.page.data.pickerPrefixText, "松风");
  assert.equal(harness.page.data.pickerSuffixText, "行者");
  assert.equal(harness.page.data.prefixIndex, 1);
  assert.equal(harness.page.data.suffixIndex, 1);
  assert.equal(harness.page.data.aliasHasChanges, false);
  assert.equal(harness.page.data.aliasSaveDisabled, true);

  // 未改动就点保存，不应消耗 7 天冷却。
  await harness.page.saveAlias();
  assert.equal(harness.calls.cloud.filter(({ name }) => name === "updateProfilePreference").length, 0);
  assert.equal(harness.calls.toasts.at(-1).title, "道号未变化");
});

test("alias action buttons share one row without overflowing the card", async () => {
  const wxss = fs.readFileSync(path.join(root, "miniprogram", "pages", "settings", "settings.wxss"), "utf8");
  const actions = wxss.match(/\.alias-actions \{([\s\S]*?)\}/)[1];

  // grid 里带 width:100% 的按钮会把轨道撑开，真机上“保存道号”会溢出到屏幕右边缘。
  assert.match(actions, /display:\s*flex/);
  assert.doesNotMatch(actions, /grid/);
  assert.match(wxss, /\.alias-actions \.secondary-button \{\s*flex:\s*1;/);
  assert.match(wxss, /\.alias-actions \.primary-button \{\s*flex:\s*1\.5;/);

  // 必须显式覆盖全局按钮的 width: 100%，否则横排依旧会溢出。
  const sharedRule = wxss.match(/\.alias-actions \.secondary-button,[\s\S]*?\}/)[0];
  assert.match(sharedRule, /width:\s*auto/);
  assert.match(sharedRule, /min-width:\s*0/);
});

test("a profile without the alias catalog reports an error instead of rendering an empty picker", async () => {
  // 场景：云端 getProfile 还是旧版，不返回 aliasCatalog / aliasSelection。
  const harness = createHarness({ profile: { alias: "青竹道友", profileVersion: 2 } });
  await harness.page.onShow();
  assert.equal(harness.page.data.aliasLoaded, false);
  assert.equal(harness.page.data.showAliasLoadError, true);
  assert.equal(harness.page.data.aliasLoadError, "道号功能暂不可用，请稍后重试。");
  assert.equal(harness.page.data.aliasCatalog.prefixes.length, 0);
  assert.equal(harness.page.data.aliasCatalog.suffixes.length, 0);
  assert.equal(harness.page.data.aliasSaveDisabled, true);
  assert.equal(harness.page.data.aliasRandomDisabled, true);
});

test("clearing local cache removes local snapshots without touching cloud records", async () => {
  const harness = createHarness();
  const keys = ["todayCultivation", "homeProfileSnapshot", "homeAutoSyncAttemptDate", "homeAutoSyncState", "recentLogsSnapshot", "realmProfileSnapshot"];
  keys.forEach((key) => harness.storage.set(key, { local: true }));
  harness.page.clearLocalData();
  harness.calls.modals[0].success({ confirm: true });
  assert.equal(harness.storage.size, 0);
  assert.equal(harness.calls.cloud.length, 0);
});

test("failed permission reads are not shown as denied and profile load failures stay recoverable", async () => {
  const harness = createHarness({ permission: new Error("getSetting failed"), profileError: new Error("cloud failed") });
  await harness.page.onShow();
  assert.equal(harness.page.data.weRunStatus, "error");
  assert.equal(harness.page.data.weRunStatusText, "状态读取失败");
  assert.equal(harness.page.data.aliasLoadError, "暂时无法读取道号，请重试。");
});

test("a stale getProfile response cannot overwrite an alias saved after that request began", async () => {
  const harness = createHarness();
  await harness.page.onShow();
  let finishOldRead;
  const callFunction = harness.wx.cloud.callFunction;
  harness.wx.cloud.callFunction = (request) => request.name === "getProfile"
    ? new Promise((resolve) => { finishOldRead = () => resolve({ result: { success: true, data: makeProfile() } }); })
    : callFunction(request);
  const oldShow = harness.page.onShow();
  await Promise.resolve();
  harness.page.onSuffixChange({ detail: { value: 1 } });
  await harness.page.saveAlias();
  finishOldRead();
  await oldShow;
  assert.equal(harness.page.data.alias, "青竹行者");
  assert.deepEqual(JSON.parse(JSON.stringify(harness.page.data.aliasSelection)), { prefixId: "p0", suffixId: "s1" });
});

test("settings content is grouped and contains no reminder copy or entry", () => {
  const settingsDir = path.join(root, "miniprogram", "pages", "settings");
  const source = ["settings.js", "settings.wxml", "settings.wxss", "settings.json"]
    .map((name) => fs.readFileSync(path.join(settingsDir, name), "utf8"))
    .join("\n");
  const appWxss = fs.readFileSync(path.join(root, "miniprogram", "app.wxss"), "utf8");
  assert.match(source, /我的修行/);
  assert.match(source, /权限/);
  assert.match(source, /隐私与数据/);
  assert.match(source, /清除本地缓存/);
  assert.match(source, /反馈入口/);
  assert.doesNotMatch(source, /提醒/);
  assert.doesNotMatch(source, /\{\{[^}]*(&&|\|\||={2,3}|!)[^}]*\}\}/);
  for (const match of source.matchAll(/wx:if="([^"]+)"/g)) {
    assert.match(match[1], /^\{\{[A-Za-z][A-Za-z0-9]*\}\}$/);
  }
  assert.match(source, /hover-class="soft-press"/);
  assert.match(appWxss, /\.soft-press\s*{[^}]*transform:\s*scale\(0\.96\)/);
  assert.match(source, /\.alias-note\s*{[^}]*font-variant-numeric:\s*tabular-nums/);
});
