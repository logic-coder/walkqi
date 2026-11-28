const logic = require("./cultivationLogic");
const { addDays } = require("./date");
const { growthData } = require("./profile");
const PROGRESS_KEYS = ["lastActiveDate", "streakDays", "currentNormalTechniqueId", "normalTechniqueDay", "completedNormalTechniqueIds", "techniqueCycleCount", "smallCycleCount"];
const TECHNIQUE_KEYS = ["normalTechniqueId", "normalTechniqueName", "normalTechniqueDay", "normalTechniqueCompleted"];
function select(object, keys) { return Object.fromEntries(keys.map((key) => [key, object[key]])); }
function union(...lists) { return [...new Set(lists.flat())]; }
function settleWindow({ user, todayRecord, yesterdayRecord, checkpoint, observations, today, openid, disableEncounter = false }) {
  const yesterday = addDays(today, -1);
  let nextUser = logic.normalizeUser(user);
  let current = todayRecord ? { ...todayRecord } : null;
  let recoveredSettlement = null;
  let todaySettlement = null;
  let nextCheckpoint = checkpoint;
  const writes = {};
  const canRecover = Boolean(user.joinedDate && user.recoveryStartDate && yesterday >= user.joinedDate && yesterday >= user.recoveryStartDate);
  let recoveryStatus = yesterdayRecord ? "recorded" : !canRecover ? "outside_window" : "missing_data";
  const run = (state, date, steps, record, extra = {}) => logic.settleCultivation({
    user: state, today: date, rawSteps: steps, existingRecord: record, seed: `${openid}_${date}`, disableEncounter, ...extra,
  });
  if (canRecover && !yesterdayRecord && observations[yesterday] === 0) recoveryStatus = "zero_steps";
  if (canRecover && !yesterdayRecord && observations[yesterday] > 0) {
    const before = current ? checkpoint?.beforeUser : nextUser;
    if (!before || before.lastActiveDate >= today) {
      recoveryStatus = "baseline_unavailable";
    } else {
      const recovered = run(before, yesterday, observations[yesterday], null);
      let todayAdjustmentQi = 0;
      if (current) {
        // Only calendar-dependent progress is replayed. Today's earned step/rare/
        // encounter rewards and player preferences remain immutable.
        const progress = run(recovered.nextUser, today, current.rawSteps, null, { disableEncounter: true });
        const normalReward = Math.max(Number(current.normalTechniqueRewardQi) || 0, progress.todayRecord.normalTechniqueRewardQi);
        const cycleReward = Math.max(Number(current.smallCycleRewardQi) || 0, progress.todayRecord.smallCycleRewardQi);
        todayAdjustmentQi = normalReward + cycleReward - (Number(current.normalTechniqueRewardQi) || 0) - (Number(current.smallCycleRewardQi) || 0);
        const inventory = logic.applyEncounterReward({ user: nextUser, reward: recovered.encounter });
        nextUser = {
          ...inventory.nextUser, ...select(progress.nextUser, PROGRESS_KEYS),
          completedNormalTechniqueIds: union(nextUser.completedNormalTechniqueIds, progress.nextUser.completedNormalTechniqueIds),
          maxStreakDays: Math.max(nextUser.maxStreakDays, progress.nextUser.maxStreakDays),
          totalQi: nextUser.totalQi + recovered.deltaQi + todayAdjustmentQi,
          cumulativeValidSteps: nextUser.cumulativeValidSteps + recovered.todayRecord.validSteps,
          encounterCount: nextUser.encounterCount + (recovered.encounter ? 1 : 0),
          totalFragmentsGained: nextUser.totalFragmentsGained + recovered.fragmentsGained,
        };
        nextUser.currentRealm = logic.getRealm(nextUser.totalQi);
        const titles = logic.computeTitleUnlocks({ user, afterUser: nextUser, afterRealm: nextUser.currentRealm,
          encounter: recovered.encounter, fragmentsGained: recovered.fragmentsGained,
          techniqueCompleted: recovered.todayRecord.normalTechniqueCompleted || progress.todayRecord.normalTechniqueCompleted });
        nextUser.unlockedTitleIds = titles.unlockedTitleIds;
        nextUser.activeTitleId = logic.resolveActiveTitleId(user.activeTitleId, titles);
        recovered.titleUnlockedIds = titles.titleUnlockedIds;
        recovered.synthesizedRareTechniqueId = inventory.synthesizedRareTechniqueId;
        recovered.todayRecord.synthesizedRareTechniqueId = inventory.synthesizedRareTechniqueId;
        recovered.todayRecord.titleUnlockedIds = titles.titleUnlockedIds;
        current = { ...current, ...select(progress.todayRecord, TECHNIQUE_KEYS), normalTechniqueRewardQi: normalReward,
          smallCycleRewardQi: cycleReward, qiGained: current.qiGained + todayAdjustmentQi, realm: nextUser.currentRealm };
        writes[today] = current;
      } else {
        nextUser = recovered.nextUser;
      }
      writes[yesterday] = { ...recovered.todayRecord, source: "recovered" };
      recoveredSettlement = {
        date: yesterday, rawSteps: recovered.todayRecord.rawSteps, deltaQi: recovered.deltaQi, todayAdjustmentQi,
        deltaSteps: recovered.deltaSteps, beforeRealm: user.currentRealm, afterRealm: nextUser.currentRealm,
        titleUnlockedIds: recovered.titleUnlockedIds, streakRestored: nextUser.streakDays > user.streakDays,
      };
      recoveryStatus = "recovered";
    }
  }
  if (!current && !nextCheckpoint && nextUser.lastActiveDate < today) {
    nextCheckpoint = { date: today, beforeUser: growthData(nextUser), version: 2 };
  }
  const beforeTodayRealm = nextUser.currentRealm;
  const previousTechniqueDay = nextUser.normalTechniqueDay;
  const hadEncounter = Boolean(current?.encounter);
  const steps = observations[today];
  if (Number.isSafeInteger(steps) && (steps > 0 || current)) {
    const settled = run(nextUser, today, steps, current);
    if (!settled.stepRollback) {
      nextUser = settled.nextUser;
      const record = { ...settled.todayRecord, source: current?.source || "normal" };
      if (JSON.stringify(record) !== JSON.stringify(current)) writes[today] = record;
      current = record;
    }
    todaySettlement = {
      date: today, deltaQi: settled.deltaQi, deltaSteps: settled.deltaSteps,
      beforeRealm: beforeTodayRealm, afterRealm: nextUser.currentRealm, previousTechniqueDay, hadEncounter,
      encounter: settled.encounter || null, titleUnlockedIds: settled.titleUnlockedIds || [],
      fragmentsGained: settled.fragmentsGained || 0, synthesizedRareTechniqueId: settled.synthesizedRareTechniqueId || "",
      smallCycleRewardQi: settled.smallCycleRewardQi || 0, overLimit: settled.overLimit,
      stepRollback: Boolean(settled.stepRollback), message: settled.message,
    };
  }
  const todayAdjustmentQi = recoveredSettlement?.todayAdjustmentQi || 0;
  if (todayAdjustmentQi) {
    todaySettlement = { ...(todaySettlement || { date: today, deltaSteps: 0, titleUnlockedIds: [], beforeRealm: beforeTodayRealm, afterRealm: nextUser.currentRealm }),
      deltaQi: (todaySettlement?.deltaQi || 0) + todayAdjustmentQi, recoveryAdjustmentQi: todayAdjustmentQi };
  }
  return { nextUser, todayRecord: current, writes, checkpoint: nextCheckpoint,
    todaySettlement, recoveredSettlement, recoveryStatus,
    pendingRecovery: canRecover && !yesterdayRecord && observations[yesterday] === undefined,
    changed: Object.keys(writes).length > 0,
    totalDeltaQi: nextUser.totalQi - user.totalQi };
}
module.exports = { settleWindow };
