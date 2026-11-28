const logic = require("./cultivationLogic");
const { identityView } = require("./identity");
const { formatChinaDate } = require("./date");
const GROWTH_KEYS = Object.keys(logic.createDefaultUser());
const DAILY_KEYS = ["date", "rawSteps", "validSteps", "baseQi", "rareBonusQi", "normalTechniqueRewardQi", "smallCycleRewardQi", "encounterQi", "qiGained", "realm", "normalTechniqueId", "normalTechniqueName", "normalTechniqueDay", "normalTechniqueCompleted", "encounter", "encounterCheckedSteps", "fragmentsGained", "synthesizedRareTechniqueId", "titleUnlockedIds", "source", "revision", "settledAt", "lastCultivatedAt"];
function pick(object, keys) { return Object.fromEntries(keys.filter((key) => object[key] !== undefined).map((key) => [key, object[key]])); }
function growthData(user) { return pick(logic.normalizeUser(user), GROWTH_KEYS); }
function publicDaily(record) { return record ? pick(record, DAILY_KEYS) : null; }
function buildProfile(user, record, openid, now = Date.now()) {
  const growth = growthData(user);
  const current = logic.getTechnique(growth.currentNormalTechniqueId);
  const offset = growth.normalTechniqueDay > 0 && growth.normalTechniqueDay < 7 ? 1 : 0;
  const nextNormalTechnique = logic.NORMAL_TECHNIQUES[(growth.techniqueCycleCount + offset) % logic.NORMAL_TECHNIQUES.length];
  const todayRecord = publicDaily(record);
  const identity = identityView(user, openid);
  const serverDate = formatChinaDate(now);
  const nextRealm = logic.REALMS.find((realm) => realm.minQi > growth.totalQi);
  const shareCard = todayRecord ? {
    date: serverDate, rawSteps: todayRecord.rawSteps, validSteps: todayRecord.validSteps,
    qiGained: todayRecord.qiGained, currentRealm: growth.currentRealm, streakDays: growth.streakDays,
    nextRealmName: nextRealm?.name || "已达最高境界", remainingQi: nextRealm ? nextRealm.minQi - growth.totalQi : 0,
    alias: identity.alias, profileVersion: identity.profileVersion, growthVersion: Number(user.growthVersion) || 0,
  } : null;
  return {
    ...growth, ...identity, joinedDate: user.joinedDate, recoveryStartDate: user.recoveryStartDate,
    growthVersion: Number(user.growthVersion) || 0, serverDate,
    currentTechnique: { ...current, day: growth.normalTechniqueDay, completed: growth.normalTechniqueDay >= 7 },
    nextNormalTechnique, smallCycleProgress: growth.techniqueCycleCount % 7,
    smallCycleProgressText: `小周天 ${growth.techniqueCycleCount % 7}/7 门`,
    activeRareTechnique: logic.getRareTechnique(growth.activeRareTechniqueId), activeTitle: logic.getTitle(growth.activeTitleId),
    rareTechniqueFragmentTarget: logic.getRareTechniqueFragmentTarget(growth.ownedRareTechniqueIds),
    completedNormalTechniques: logic.NORMAL_TECHNIQUES.filter((item) => growth.completedNormalTechniqueIds.includes(item.id)),
    ownedRareTechniques: logic.RARE_TECHNIQUES.filter((item) => growth.ownedRareTechniqueIds.includes(item.id)),
    unlockedTitles: logic.TITLES.filter((item) => growth.unlockedTitleIds.includes(item.id)),
    catalogs: { normalTechniques: logic.NORMAL_TECHNIQUES, rareTechniques: logic.RARE_TECHNIQUES, titles: logic.TITLES },
    todayCultivated: Boolean(todayRecord), todayRecord, shareCard,
  };
}
module.exports = { growthData, publicDaily, buildProfile };
