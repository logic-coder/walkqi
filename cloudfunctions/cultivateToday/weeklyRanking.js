const ALIAS_PREFIXES = ["青竹", "松风", "云岫", "石径", "晨露", "清溪", "远山", "明灯", "白鹿", "玄微"];
const ALIAS_SUFFIXES = ["道友", "行者", "修士", "步客", "同修", "问道者"];

function hashText(text) {
  let hash = 2166136261;
  const value = String(text || "");
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function buildAnonymousAlias(openid) {
  const hash = hashText(openid);
  const prefix = ALIAS_PREFIXES[hash % ALIAS_PREFIXES.length];
  const suffix = ALIAS_SUFFIXES[Math.floor(hash / ALIAS_PREFIXES.length) % ALIAS_SUFFIXES.length];
  return `${prefix}${suffix}`;
}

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
    alias: buildAnonymousAlias(openid),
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
  const _ = db.command;
  const resp = await db
    .collection("daily_steps")
    .where({
      openid,
      date: _.gte(weekMeta.weekStart),
    })
    .limit(20)
    .get();
  const records = (resp.data || []).filter((item) => item.date <= weekMeta.weekEnd);
  const data = buildWeeklyRankingData({
    openid,
    user,
    activeTitleName,
    weekMeta,
    records,
    serverDate: db.serverDate(),
  });

  await db.collection("weekly_rankings").doc(`${weekMeta.weekId}_${openid}`).set({ data });
  return data;
}

module.exports = {
  buildAnonymousAlias,
  buildWeeklyRankingData,
  getWeekMeta,
  updateWeeklyRanking,
};
