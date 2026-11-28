const { buildAnonymousAlias, identityView } = require("./shared/identity");
const { addDays } = require("./shared/date");
const { readOptional } = require("./shared/persistence");

function getChinaDateParts(dateText) {
  const parts = String(dateText || "").split("-").map((item) => Number(item));
  if (parts.length === 3 && parts.every((item) => Number.isFinite(item))) {
    return { year: parts[0], month: parts[1] - 1, day: parts[2] };
  }
  const date = new Date(Date.now() + 8 * 60 * 60 * 1000);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
  };
}

function formatDate(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function getWeekMeta(today) {
  const parts = getChinaDateParts(today);
  const date = new Date(Date.UTC(parts.year, parts.month, parts.day));
  const day = date.getUTCDay() || 7;
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - day + 1);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);

  const thursday = new Date(date);
  thursday.setUTCDate(date.getUTCDate() + 4 - day);
  const weekYear = thursday.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7);

  return {
    weekId: `${weekYear}-W${String(week).padStart(2, "0")}`,
    weekStart: formatDate(monday),
    weekEnd: formatDate(sunday),
  };
}

function buildWeeklyRankingData({ openid, user, activeTitleName, weekMeta, records, serverDate }) {
  const weeklyQi = records.reduce((sum, item) => sum + (Number(item.qiGained) || 0), 0);
  const weeklyValidSteps = records.reduce((sum, item) => sum + (Number(item.validSteps) || 0), 0);
  return {
    weekId: weekMeta.weekId,
    openid,
    alias: identityView(user, openid).alias,
    currentRealm: user.currentRealm || "炼气一层",
    activeTitleName: activeTitleName || "未获称号",
    weeklyQi,
    weeklyValidSteps,
    lastCultivatedDate: user.lastActiveDate || "",
    updatedAt: serverDate,
  };
}

async function updateWeeklyRanking({ db, openid, user, activeTitleName, today }) {
  const weekMeta = getWeekMeta(today);
  return db.runTransaction(async (tx) => {
    const latest = await readOptional(tx, "users", openid);
    if (!latest) return null;
    const records = [];
    for (let i = 0; i < 7; i += 1) {
      const record = await readOptional(tx, "daily_steps", `${openid}_${addDays(weekMeta.weekStart, i)}`);
      if (record) records.push(record);
    }
    const data = buildWeeklyRankingData({ openid, user: latest, activeTitleName, weekMeta, records, serverDate: Date.now() });
    await tx.collection("weekly_rankings").doc(`${weekMeta.weekId}_${openid}`).set({ data });
    const pendingRankingDates = (latest.pendingRankingDates || []).filter((date) => date < weekMeta.weekStart || date > weekMeta.weekEnd);
    await tx.collection("users").doc(openid).update({ data: { pendingRankingDates } });
    return data;
  });
}

module.exports = {
  buildAnonymousAlias,
  buildWeeklyRankingData,
  getWeekMeta,
  updateWeeklyRanking,
};
