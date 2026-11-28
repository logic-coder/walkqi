const test = require("node:test");
const assert = require("node:assert/strict");
const { createDatabase, loadFunction } = require("./helpers/cloudHarness");
const { createDefaultUser, calcQi } = require("../shared/cultivationLogic");
const { formatChinaDate, addDays, chinaTimeMs } = require("../shared/date");
const { readVerifiedSteps } = require("../shared/weRun");
const today = formatChinaDate(), yesterday = addDays(today, -1);
function setup() {
  const initial = { ...createDefaultUser(), lastActiveDate: addDays(today, -2), totalQi: 9000, streakDays: 5,
    normalTechniqueDay: 5, joinedDate: addDays(today, -10), recoveryStartDate: addDays(today, -10), alias: "远山道友" };
  const memory = createDatabase({ users: { test: initial } });
  let steps = { [yesterday]: 100, [today]: 200 };
  const sdk = { init() {}, database: () => memory.db, getWXContext: () => ({ OPENID: "test", APPID: "app" }),
    getOpenData: async ({ list }) => {
      if (list[0] !== "valid") throw new Error("credential expired or belongs to another user");
      return { list: [{ cloudID: "valid", data: { watermark: { appid: "app" }, stepInfoList:
        Object.entries(steps).map(([date, step]) => ({ timestamp: chinaTimeMs(date, 12) / 1000, step })) } }] };
    } };
  return { ...memory, initial, sdk, main: loadFunction("cultivateToday", sdk), setSteps: (next) => { steps = next; } };
}
test("verified requests settle once under concurrent retries and publish exact weekly totals", async () => {
  const state = setup();
  const a = state.main({ cloudID: "valid", rawSteps: 999999, openid: "other" });
  const b = state.main({ cloudID: "valid" });
  const one = await a, two = await b;
  assert.equal(one.success, true);
  assert.equal(two.success, true);
  assert.equal(one.recoveredSettlement.deltaQi, 100);
  const snapshot = state.snapshot();
  const days = Object.values(snapshot.daily_steps);
  const sum = days.reduce((n, row) => n + row.qiGained, 0);
  assert.equal(snapshot.users.test.totalQi - state.initial.totalQi, sum);
  assert.equal(snapshot.users.test.streakDays, 7);
  assert.equal(Object.keys(snapshot.cultivation_logs).length, 1);
  assert.equal(Object.values(snapshot.weekly_rankings).reduce((n, row) => n + row.weeklyQi, 0), sum);
  assert.equal(two.deltaQi, 0);
});
test("a write failure rolls back daily records, user, checkpoint and receipt together", async () => {
  const state = setup();
  state.failOnce((name) => name === "cultivation_logs");
  const failed = await state.main({ cloudID: "valid" });
  assert.equal(failed.success, false);
  const snapshot = state.snapshot();
  assert.equal(snapshot.daily_steps, undefined);
  assert.equal(snapshot.cultivation_checkpoints, undefined);
  assert.equal(snapshot.users.test.totalQi, 9000);
  const retry = await state.main({ cloudID: "valid" });
  assert.equal(retry.success, true);
  assert.equal(state.snapshot().users.test.streakDays, 7);
});
test("ranking failure leaves a retry marker without changing committed cultivation success", async () => {
  const state = setup();
  state.failOnce((name) => name === "weekly_rankings");
  const first = await state.main({ cloudID: "valid" });
  assert.equal(first.success, true);
  assert.ok(state.snapshot().users.test.pendingRankingDates.length);
  const qi = state.snapshot().users.test.totalQi;
  await state.main({ cloudID: "valid" });
  assert.equal(state.snapshot().users.test.totalQi, qi);
  assert.deepEqual(state.snapshot().users.test.pendingRankingDates, []);
});
test("zero today can recover yesterday; subsequent late recovery never duplicates today", async () => {
  const zero = setup();
  zero.setSteps({ [yesterday]: 100, [today]: 0 });
  const first = await zero.main({ cloudID: "valid" });
  assert.equal(first.data.todayRecord, null);
  assert.equal(first.recoveredSettlement.deltaQi, calcQi(100));
  const late = setup();
  late.setSteps({ [today]: 200 });
  const early = await late.main({ cloudID: "valid" });
  late.setSteps({ [yesterday]: 100, [today]: 200 });
  const recovered = await late.main({ cloudID: "valid" });
  assert.equal(early.data.streakDays, 1);
  assert.equal(recovered.data.streakDays, 7);
  assert.equal(recovered.data.todayRecord.baseQi, early.data.todayRecord.baseQi);
  assert.equal(recovered.recoveredSettlement.todayAdjustmentQi, 500);
});
test("invalid, foreign and plaintext credentials cannot write cultivation", async () => {
  const state = setup();
  for (const input of [{ rawSteps: 9000 }, { cloudID: "foreign" }, { cloudID: "expired" }, { stepInfoList: [{ step: 1000 }] }]) {
    assert.equal((await state.main(input)).success, false);
  }
  assert.equal(state.snapshot().daily_steps, undefined);
  const unsafe = { ...state.sdk, getOpenData: async () => ({ list: [{ cloudID: "valid", data: { openid: "someone-else", stepInfoList: [] } }] }) };
  await assert.rejects(readVerifiedSteps(unsafe, { cloudID: "valid" }));
  const nativeSDK = { ...state.sdk, getOpenData: async () => ({ errCode: 0, list: [{
    stepInfoList: [{ timestamp: chinaTimeMs(today, 12) / 1000, step: 5089 }],
    watermark: { appid: "app" },
  }] }) };
  assert.equal((await readVerifiedSteps(nativeSDK, { cloudID: "valid" })).days[today], 5089);
});
test("profile creation and alias changes cannot overwrite concurrent settlement", async () => {
  const state = setup();
  const profile = loadFunction("getProfile", state.sdk);
  const preference = loadFunction("updateProfilePreference", state.sdk);
  const cultivation = state.main({ cloudID: "valid" });
  const rename = preference({ type: "alias", prefixId: "p1", suffixId: "s1" });
  await profile();
  await cultivation;
  assert.equal((await rename).success, true);
  const final = await profile();
  assert.equal(final.data.alias, "松风行者");
  assert.equal(final.data.streakDays, 7);
  assert.equal(final.data.openid, undefined);
  assert.equal(final.data.todayRecord.openid, undefined);
});
