const test = require("node:test");
const assert = require("node:assert/strict");
const { createDatabase, loadFunction } = require("./helpers/cloudHarness");
const { formatChinaDate, chinaTimeMs } = require("../shared/date");
const { getChinaWeekId } = require("../cloudfunctions/getWeeklyLeaderboard/leaderboardLogic");

const today = formatChinaDate();

function weRunSdk({ openid = "u1", appid = "app", steps = [], credential = "cred" } = {}) {
  return {
    init() {},
    getWXContext: () => ({ OPENID: openid, APPID: appid }),
    async getOpenData({ list }) {
      if (list[0] !== credential) throw new Error("credential expired or belongs to another user");
      const list1 = steps.map(([date, step]) => ({ timestamp: chinaTimeMs(date, 12) / 1000, step }));
      return { list: [{ cloudID: credential, data: { watermark: { appid }, stepInfoList: list1 } }] };
    },
  };
}

test("syncWeRunData returns verified steps without trusting client supplied values", async () => {
  const memory = createDatabase();
  const main = loadFunction("syncWeRunData", weRunSdk({ steps: [[today, 4321]] }));

  const ok = await main({ cloudID: "cred", rawSteps: 999999, openid: "other" });
  assert.equal(ok.success, true);
  assert.equal(ok.rawSteps, 4321);

  const missing = await main({});
  assert.equal(missing.success, false);
  assert.equal(missing.errCode, "CLIENT_UPDATE_REQUIRED");

  const expired = await main({ cloudID: "wrong" });
  assert.equal(expired.success, false);
  assert.equal(expired.errCode, "WERUN_DATA_UNAVAILABLE");
  assert.doesNotMatch(expired.errMsg, /expired|cloud|openid/i);
});

test("getRecentLogs returns public daily fields and never leaks openid", async () => {
  const memory = createDatabase({
    daily_steps: {
      [`u1_${today}`]: {
        openid: "u1",
        date: today,
        rawSteps: 8264,
        validSteps: 8264,
        qiGained: 7711,
        baseQi: 7132,
        rareBonusQi: 355,
        normalTechniqueRewardQi: 0,
        smallCycleRewardQi: 0,
        encounterQi: 224,
        encounter: null,
        realm: "结丹后期",
      },
    },
  });
  const main = loadFunction("getRecentLogs", {
    init() {},
    database: () => memory.db,
    getWXContext: () => ({ OPENID: "u1" }),
  });

  const result = await main({ days: 7 });
  assert.equal(result.success, true);
  assert.equal(result.data.length, 1);
  const row = result.data[0];
  assert.equal(row.dateLabel, "今天");
  assert.equal(row.rawSteps, 8264);
  assert.equal(row.qiGained, 7711);
  assert.equal(row.baseQi, 7132);
  assert.equal(row.realm, "结丹后期");
  assert.equal(row.openid, undefined);
});

test("getWeeklyLeaderboard ranks real daily records and strips openid from the payload", async () => {
  const memory = createDatabase({
    daily_steps: {
      [`a_${today}`]: { openid: "openid-secret-a", date: today, qiGained: 500, validSteps: 8000, realm: "筑基初期" },
      [`b_${today}`]: { openid: "openid-secret-b", date: today, qiGained: 300, validSteps: 6000, realm: "炼气八层" },
    },
    users: {
      "openid-secret-a": { alias: "松风行者" },
      "openid-secret-b": { alias: "白鹿道友" },
    },
  });
  const main = loadFunction("getWeeklyLeaderboard", {
    init() {},
    database: () => memory.db,
    getWXContext: () => ({ OPENID: "openid-secret-a" }),
  });

  const result = await main({ limit: 10 });
  assert.equal(result.success, true);
  assert.equal(result.data.weekId, getChinaWeekId());
  assert.equal(result.data.top.length, 2);
  assert.equal(result.data.top[0].alias, "松风行者");
  assert.equal(result.data.top[0].rank, 1);
  assert.equal(result.data.top[0].weeklyQi, 500);
  assert.equal(result.data.me.isMine, true);
  assert.equal(JSON.stringify(result).includes("openid-secret"), false);
});

test("trackEvent stores whitelisted events with sanitized metadata only", async () => {
  const memory = createDatabase();
  const main = loadFunction("trackEvent", {
    init() {},
    database: () => memory.db,
    getWXContext: () => ({ OPENID: "u1" }),
  });

  const ok = await main({
    eventName: "open_home",
    page: "pages/index/index",
    metadata: { rawSteps: 100, flag: true, longText: "x".repeat(200), nested: { a: 1 } },
  });
  assert.equal(ok.success, true);

  const rows = Object.values(memory.snapshot().analytics_events);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].eventName, "open_home");
  assert.equal(rows[0].openid, "u1");
  assert.equal(rows[0].metadata.rawSteps, 100);
  assert.equal(rows[0].metadata.flag, true);
  assert.equal(rows[0].metadata.nested, undefined);
  assert.equal(rows[0].metadata.longText.length, 120);

  const rejected = await main({ eventName: "unknown_event" });
  assert.equal(rejected.success, false);
  assert.equal(Object.keys(memory.snapshot().analytics_events).length, 1);
});
