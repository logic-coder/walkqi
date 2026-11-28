const cloud = require("wx-server-sdk");
const {
  buildRowsFromDailyRecords,
  formatLeaderboard,
  getChinaWeekDateRange,
  getChinaWeekId,
} = require("./leaderboardLogic");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();
const { identityView } = require("./shared/identity");

async function ensureCollection(name) {
  try {
    await db.createCollection(name);
  } catch (err) {
    // Existing collections throw; that state is fine for this app.
  }
}

exports.main = async (event = {}) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    if (!openid) {
      return { success: false, errMsg: "未获取到 openid" };
    }

    await ensureCollection("weekly_rankings");
    await ensureCollection("daily_steps");
    const limit = Math.min(Math.max(Number(event.limit) || 20, 1), 50);
    const weekId = getChinaWeekId();
    const _ = db.command;
    const weekRange = getChinaWeekDateRange();
    const [rankingResp, dailyResp] = await Promise.all([
      db
      .collection("weekly_rankings")
      .where({ weekId })
      .orderBy("weeklyQi", "desc")
      .orderBy("weeklyValidSteps", "desc")
      .limit(1000)
      .get(),
      db
        .collection("daily_steps")
        .where({
          date: _.gte(weekRange.weekStart),
        })
        .limit(1000)
        .get(),
    ]);
    const profileByOpenid = {};
    for (const row of rankingResp.data || []) {
      if (!row.openid) continue;
      profileByOpenid[row.openid] = row;
    }
    const dailyRecords = (dailyResp.data || []).filter((row) => row.date <= weekRange.weekEnd);
    const rows = buildRowsFromDailyRecords(dailyRecords, profileByOpenid);

    const visible = new Set(rows.slice(0, limit).map((row) => row.openid));
    visible.add(openid);
    const aliases = new Map();
    const profiles = await db.collection("users").where({ _id: _.in([...visible]) }).limit(100).get();
    for (const profile of profiles.data || []) {
      aliases.set(profile._id, identityView(profile, profile._id).alias);
    }
    // formatLeaderboard strips openid; replace names by rank-list position first.
    const enriched = rows.map((row) => aliases.has(row.openid) ? { ...row, alias: aliases.get(row.openid) } : row);
    return {
      success: true,
      data: formatLeaderboard(enriched, openid, limit),
    };
  } catch (err) {
    return {
      success: false,
      errMsg: err.message || String(err),
    };
  }
};
