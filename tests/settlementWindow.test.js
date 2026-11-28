const test = require("node:test");
const assert = require("node:assert/strict");
const { settleWindow } = require("../shared/settlementWindow");
const logic = require("../shared/cultivationLogic");
const { changeAlias, identityView, buildAnonymousAlias } = require("../shared/identity");
const { buildProfile } = require("../shared/profile");
const { formatChinaDate, addDays, chinaTimeMs } = require("../shared/date");
const today = "2026-11-05", yesterday = "2026-11-04";
function user(day = 5) {
  return { ...logic.createDefaultUser(), lastActiveDate: "2026-11-03", streakDays: day, normalTechniqueDay: day,
    totalQi: 10000, joinedDate: "2026-10-01", recoveryStartDate: "2026-11-01" };
}
function settle(options = {}) {
  return settleWindow({ today, openid: "test", user: user(), observations: { [yesterday]: 1000, [today]: 2000 }, disableEncounter: true, ...options });
}
test("yesterday then today preserves qi attribution and completes a seven-day technique", () => {
  const result = settle();
  assert.equal(result.nextUser.streakDays, 7);
  assert.equal(result.writes[yesterday].qiGained, 1000);
  assert.equal(result.writes[today].normalTechniqueRewardQi, 500);
  assert.equal(result.todaySettlement.deltaQi, 2500);
  assert.equal(result.recoveredSettlement.deltaQi, 1000);
  assert.equal(result.totalDeltaQi, 3500);
  assert.equal(result.writes[yesterday].source, "recovered");
});
test("late recovery equals ordered progress while preserving today's earned rewards", () => {
  const early = settle({ observations: { [today]: 2000 } });
  assert.equal(early.nextUser.streakDays, 1);
  assert.equal(early.pendingRecovery, true);
  const late = settle({ user: early.nextUser, todayRecord: early.todayRecord, checkpoint: early.checkpoint });
  const ordered = settle();
  assert.equal(late.nextUser.streakDays, ordered.nextUser.streakDays);
  assert.equal(late.nextUser.totalQi, ordered.nextUser.totalQi);
  assert.equal(late.todayRecord.baseQi, early.todayRecord.baseQi);
  assert.equal(late.todayRecord.rareBonusQi, early.todayRecord.rareBonusQi);
  assert.deepEqual(late.todayRecord.encounter, early.todayRecord.encounter);
  assert.equal(late.recoveredSettlement.todayAdjustmentQi, 500);
  const repeat = settle({ user: late.nextUser, todayRecord: late.todayRecord, yesterdayRecord: late.writes[yesterday], checkpoint: early.checkpoint });
  assert.equal(repeat.totalDeltaQi, 0);
  assert.equal(repeat.recoveredSettlement, null);
  assert.equal(repeat.changed, false);
});
test("zero today still recovers yesterday, zero or missing yesterday never fabricates a day", () => {
  const result = settle({ observations: { [today]: 0, [yesterday]: 1000 } });
  assert.equal(result.todayRecord, null);
  assert.equal(result.nextUser.lastActiveDate, yesterday);
  assert.equal(result.nextUser.totalQi, 11000);
  for (const steps of [0, undefined]) {
    const observations = { [today]: 2000 };
    if (steps !== undefined) observations[yesterday] = steps;
    const value = settle({ observations });
    assert.equal(value.recoveredSettlement, null);
    assert.equal(value.nextUser.streakDays, 1);
  }
});
test("join date and cutover forbid speculative historic recovery", () => {
  for (const patch of [{ joinedDate: today }, { recoveryStartDate: today }]) {
    const value = settle({ user: { ...user(), ...patch } });
    assert.equal(value.recoveredSettlement, null);
  }
  const early = settle({ observations: { [today]: 2000 } });
  const late = settle({ user: early.nextUser, todayRecord: early.todayRecord });
  assert.equal(late.recoveryStatus, "baseline_unavailable");
  assert.equal(late.recoveredSettlement, null);
});
test("one-day recovery cannot bridge a larger absence", () => {
  const result = settle({ user: { ...user(), lastActiveDate: "2026-11-02" } });
  assert.equal(result.nextUser.streakDays, 2);
  assert.equal(result.nextUser.normalTechniqueDay, 2);
});
test("recovery completes a small cycle once and rotates the next technique", () => {
  const initial = { ...user(48), techniqueCycleCount: 6, normalTechniqueDay: 6,
    currentNormalTechniqueId: logic.NORMAL_TECHNIQUES[6].id, completedNormalTechniqueIds: logic.NORMAL_TECHNIQUES.slice(0, 6).map((t) => t.id) };
  const early = settle({ user: initial, observations: { [today]: 2000 } });
  const late = settle({ user: early.nextUser, todayRecord: early.todayRecord, checkpoint: early.checkpoint });
  assert.equal(late.writes[yesterday].smallCycleRewardQi, 3000);
  assert.equal(late.nextUser.smallCycleCount, 1);
  assert.equal(late.nextUser.techniqueCycleCount, 7);
  assert.equal(late.todayRecord.normalTechniqueDay, 1);
  assert.equal(late.todayRecord.normalTechniqueId, logic.NORMAL_TECHNIQUES[7].id);
});
test("late recovery uses checkpoint equipment, keeps newer preferences and today's encounter", () => {
  const initial = { ...user(), ownedRareTechniqueIds: ["taiyi_buxu", "qingwei_yinqi"], activeRareTechniqueId: "taiyi_buxu" };
  const early = settle({ user: initial, observations: { [today]: 2000 } });
  const late = settle({ user: { ...early.nextUser, activeRareTechniqueId: "qingwei_yinqi", alias: "远山行者" }, todayRecord: early.todayRecord, checkpoint: early.checkpoint });
  assert.equal(late.writes[yesterday].rareBonusQi, 30);
  assert.equal(late.todayRecord.rareBonusQi, 60);
  assert.equal(late.nextUser.activeRareTechniqueId, "qingwei_yinqi");
  assert.equal(late.nextUser.alias, "远山行者");
});
test("same-day encounter count increases once, not on each subsequent sync", () => {
  const first = logic.settleCultivation({ user: user(), today, rawSteps: 2000, seed: "test", forcedEncounter: { id: "x", qi: 100, fragments: 1 } });
  const repeat = logic.settleCultivation({ user: first.nextUser, existingRecord: first.todayRecord, today, rawSteps: 2100, seed: "test" });
  assert.equal(first.nextUser.encounterCount, 1);
  assert.equal(repeat.nextUser.encounterCount, 1);
  assert.equal(repeat.nextUser.totalFragmentsGained, 1);
});
test("China dates cross weeks and years without relying on device timezone", () => {
  assert.equal(formatChinaDate(Date.parse("2026-12-31T16:00:00Z")), "2027-01-01");
  assert.equal(addDays("2027-01-01", -1), "2026-12-31");
  assert.equal(chinaTimeMs("2026-11-05", 20, 30), Date.parse("2026-11-05T12:30:00Z"));
});
test("alias keeps old defaults and enforces seven days without charging identical saves", () => {
  const now = Date.now();
  const first = changeAlias({}, { prefixId: "p2", suffixId: "s3" }, now);
  assert.equal(first.alias, "云岫步客");
  assert.deepEqual(changeAlias(first, first.aliasSelection, now + 1), {});
  assert.throws(() => changeAlias(first, { prefixId: "p3", suffixId: "s3" }, now + 1), /七天/);
  assert.equal(changeAlias(first, { prefixId: "p3", suffixId: "s3" }, now + 7 * 86400000).alias, "石径步客");
  assert.throws(() => changeAlias({}, { prefixId: "custom", suffixId: "s3" }, now), /有效/);
  assert.equal(identityView({}, "test").alias, buildAnonymousAlias("test"));
});
test("public profiles whitelist private fields and daily cards exclude recovery", () => {
  const result = settle();
  const profile = buildProfile({ ...result.nextUser, openid: "secret", pendingRankingDates: [today], alias: "青竹道友" },
    { ...result.todayRecord, openid: "secret", beforeUser: user() }, "test", chinaTimeMs(today, 20));
  assert.equal(profile.openid, undefined);
  assert.equal(profile.pendingRankingDates, undefined);
  assert.equal(profile.todayRecord.openid, undefined);
  assert.equal(profile.todayRecord.beforeUser, undefined);
  assert.equal(profile.shareCard.qiGained, result.todayRecord.qiGained);
  assert.equal(profile.shareCard.rawSteps, 2000);
});
