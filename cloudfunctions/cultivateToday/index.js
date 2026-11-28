const cloud = require("wx-server-sdk");
const { ensureUser, readOptional } = require("./shared/persistence");
const { growthData, buildProfile } = require("./shared/profile");
const { readVerifiedSteps } = require("./shared/weRun");
const { settleWindow } = require("./shared/settlementWindow");
const { formatChinaDate } = require("./shared/date");
const { getTitle } = require("./shared/cultivationLogic");
const { updateWeeklyRanking, getWeekMeta } = require("./weeklyRanking");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
// 新的结算流程会写入 cultivation_checkpoints。集合必须先在事务外建好：
// 集合不存在时，事务里的 doc().get() 会直接抛错，整次炼化都会失败。
const REQUIRED_COLLECTIONS = [
  "users", "daily_steps", "cultivation_logs", "weekly_rankings", "cultivation_checkpoints",
];
let collectionsReady = false;
async function ensureCollections() {
  if (collectionsReady) return;
  await Promise.all(REQUIRED_COLLECTIONS.map(async (name) => {
    try { await db.createCollection(name); }
    catch (error) { /* 集合已存在即可 */ }
  }));
  collectionsReady = true;
}
async function refreshRankings(openid) {
  const current = await readOptional(db, "users", openid);
  const title = current?.activeTitleId ? getTitle(current.activeTitleId) : null;
  const activeTitleName = title ? title.name : "未获称号";
  const attempted = new Set();
  for (const date of current?.pendingRankingDates || []) {
    const week = getWeekMeta(date).weekId;
    if (attempted.has(week)) continue;
    attempted.add(week);
    try { await updateWeeklyRanking({ db, openid, user: current, activeTitleName, today: date }); }
    catch (error) { console.warn("weekly ranking update pending", error); }
  }
}
exports.main = async (event = {}) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    if (!openid) return { success: false, errMsg: "请重新打开小程序后重试" };
    await ensureCollections();
    const now = Date.now();
    const verified = await readVerifiedSteps(cloud, event, now);
    await ensureUser(db, openid, now);
    const result = await db.runTransaction(async (tx) => {
      if (formatChinaDate() !== verified.today) throw Object.assign(new Error("日期已变化，请重新同步"), { code: "DATE_CHANGED" });
      const user = await readOptional(tx, "users", openid);
      const todayId = `${openid}_${verified.today}`;
      const yesterdayId = `${openid}_${verified.yesterday}`;
      const todayRecord = await readOptional(tx, "daily_steps", todayId);
      const yesterdayRecord = await readOptional(tx, "daily_steps", yesterdayId);
      const checkpoint = await readOptional(tx, "cultivation_checkpoints", todayId);
      const settlement = settleWindow({ user, todayRecord, yesterdayRecord, checkpoint,
        observations: verified.days, today: verified.today, openid });
      const revision = (Number(user.growthVersion) || 0) + (settlement.changed ? 1 : 0);
      const dates = Object.keys(settlement.writes);
      for (const date of dates) {
        const { _id, ...record } = settlement.writes[date];
        const data = { ...record, openid, date, revision, settledAt: record.settledAt || now, lastCultivatedAt: now };
        await tx.collection("daily_steps").doc(`${openid}_${date}`).set({ data });
        if (date === verified.today) settlement.todayRecord = data;
      }
      if (!checkpoint && settlement.checkpoint) {
        await tx.collection("cultivation_checkpoints").doc(todayId).set({ data: { ...settlement.checkpoint, createdAt: now } });
      }
      const next = { ...user, ...growthData(settlement.nextUser), growthVersion: revision };
      if (settlement.changed) {
        await tx.collection("users").doc(openid).update({ data: { ...growthData(next), growthVersion: revision,
          pendingRankingDates: [...new Set([...(user.pendingRankingDates || []), ...dates])], updatedAt: now } });
        await tx.collection("cultivation_logs").doc(`${openid}_${revision}`).set({ data: {
          openid, revision, date: verified.today, dates, action: settlement.recoveredSettlement ? "cultivate_with_recovery" : "cultivate",
          beforeQi: user.totalQi, afterQi: next.totalQi, deltaQi: settlement.totalDeltaQi,
          todaySettlement: settlement.todaySettlement, recoveredSettlement: settlement.recoveredSettlement, createdAt: now,
        } });
      }
      const today = settlement.todaySettlement;
      return { success: true, alreadyCultivated: !settlement.changed, cumulativeSettlement: true,
        deltaQi: today?.deltaQi || 0, deltaSteps: today?.deltaSteps || 0, overLimit: today?.overLimit || false,
        encounter: today?.encounter || null, fragmentsGained: today?.fragmentsGained || 0,
        synthesizedRareTechniqueId: today?.synthesizedRareTechniqueId || "", titleUnlockedIds: today?.titleUnlockedIds || [],
        smallCycleRewardQi: today?.smallCycleRewardQi || 0, todaySettlement: today, recoveredSettlement: settlement.recoveredSettlement,
        pendingRecovery: settlement.pendingRecovery, recoveryStatus: settlement.recoveryStatus, resultVersion: revision,
        rawSteps: verified.days[verified.today] ?? null, data: buildProfile(next, settlement.todayRecord, openid, now) };
    });
    try { await refreshRankings(openid); } catch (error) { console.warn("ranking refresh pending", error); }
    return result;
  } catch (error) {
    console.error("cultivateToday failed", error);
    const safe = ["CLIENT_UPDATE_REQUIRED", "DATE_CHANGED", "WERUN_DATA_UNAVAILABLE"];
    return { success: false, errCode: error.code || "SETTLEMENT_UNAVAILABLE", errMsg: safe.includes(error.code) ? error.message : "暂时无法完成炼化，请稍后重试。" };
  }
};
