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

function getChinaDateParts(time = Date.now()) {
  const date = new Date(Number(time) + 8 * 60 * 60 * 1000);
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth(),
    day: date.getUTCDate(),
  };
}

function getChinaWeekId(time = Date.now()) {
  const parts = getChinaDateParts(time);
  const date = new Date(Date.UTC(parts.year, parts.month, parts.day));
  const day = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - day);
  const weekYear = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil((((date - yearStart) / 86400000) + 1) / 7);
  return `${weekYear}-W${String(week).padStart(2, "0")}`;
}

function getChinaWeekRange(time = Date.now()) {
  const range = getChinaWeekDateRange(time);
  const format = (value) => value.slice(5).replace("-", ".");
  return `${format(range.weekStart)}-${format(range.weekEnd)}`;
}

function getChinaWeekDateRange(time = Date.now()) {
  const parts = getChinaDateParts(time);
  const date = new Date(Date.UTC(parts.year, parts.month, parts.day));
  const day = date.getUTCDay() || 7;
  const monday = new Date(date);
  monday.setUTCDate(date.getUTCDate() - day + 1);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  const format = (value) => `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}-${String(value.getUTCDate()).padStart(2, "0")}`;
  return {
    weekId: getChinaWeekId(time),
    weekStart: format(monday),
    weekEnd: format(sunday),
  };
}

function buildAnonymousAlias(openid) {
  const hash = hashText(openid);
  const prefix = ALIAS_PREFIXES[hash % ALIAS_PREFIXES.length];
  const suffix = ALIAS_SUFFIXES[Math.floor(hash / ALIAS_PREFIXES.length) % ALIAS_SUFFIXES.length];
  return `${prefix}${suffix}`;
}

function sanitizeRow(row, rank, isMine = false) {
  return {
    rank,
    alias: row.alias || buildAnonymousAlias(row.openid),
    currentRealm: row.currentRealm || "未入境",
    activeTitleName: row.activeTitleName || "未获称号",
    weeklyQi: Number(row.weeklyQi) || 0,
    weeklyValidSteps: Number(row.weeklyValidSteps) || 0,
    isMine,
  };
}

function sortRows(rows) {
  return [...(Array.isArray(rows) ? rows : [])].sort((a, b) => {
    const qiDelta = (Number(b.weeklyQi) || 0) - (Number(a.weeklyQi) || 0);
    if (qiDelta !== 0) return qiDelta;
    return (Number(b.weeklyValidSteps) || 0) - (Number(a.weeklyValidSteps) || 0);
  });
}

function buildRowsFromDailyRecords(records = [], profileByOpenid = {}) {
  const grouped = new Map();
  for (const record of Array.isArray(records) ? records : []) {
    const openid = record && record.openid;
    if (!openid) continue;
    const current = grouped.get(openid) || {
      openid,
      weeklyQi: 0,
      weeklyValidSteps: 0,
      latestDate: "",
      currentRealm: "",
    };
    const date = String(record.date || "");
    current.weeklyQi += Number(record.qiGained) || 0;
    current.weeklyValidSteps += Number(record.validSteps) || 0;
    if (date >= current.latestDate) {
      current.latestDate = date;
      current.currentRealm = record.realm || record.currentRealm || current.currentRealm || "未入境";
    }
    grouped.set(openid, current);
  }

  return sortRows(Array.from(grouped.values()).map((row) => {
    const profile = profileByOpenid[row.openid] || {};
    return {
      ...row,
      alias: profile.alias || buildAnonymousAlias(row.openid),
      activeTitleName: profile.activeTitleName || "未获称号",
      currentRealm: profile.currentRealm || row.currentRealm || "未入境",
    };
  }));
}

function formatLeaderboard(rows, openid, limit = 20, time = Date.now(), explicitMeRow = null, explicitMeRank = 0) {
  const sorted = sortRows(rows);
  const myIndex = sorted.findIndex((row) => row.openid === openid);
  const top = sorted.slice(0, Math.max(Number(limit) || 20, 1)).map((row, index) => (
    sanitizeRow(row, index + 1, row.openid === openid)
  ));
  const me = explicitMeRow
    ? sanitizeRow(explicitMeRow, Math.max(Number(explicitMeRank) || 0, 0), true)
    : (myIndex >= 0
      ? sanitizeRow(sorted[myIndex], myIndex + 1, true)
      : {
      rank: 0,
      alias: "",
      currentRealm: "",
      activeTitleName: "",
      weeklyQi: 0,
      weeklyValidSteps: 0,
      isMine: false,
    });

  return {
    weekId: getChinaWeekId(time),
    weekRange: getChinaWeekRange(time),
    top,
    me,
  };
}

module.exports = {
  buildAnonymousAlias,
  buildRowsFromDailyRecords,
  formatLeaderboard,
  getChinaWeekDateRange,
  getChinaWeekId,
  getChinaWeekRange,
  sortRows,
};
