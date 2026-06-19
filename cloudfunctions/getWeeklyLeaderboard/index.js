const cloud = require("wx-server-sdk");
const {
  formatLeaderboard,
  getChinaWeekId,
} = require("./leaderboardLogic");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();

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
    const limit = Math.min(Math.max(Number(event.limit) || 20, 1), 50);
    const weekId = getChinaWeekId();
    const _ = db.command;
    const resp = await db
      .collection("weekly_rankings")
      .where({ weekId })
      .orderBy("weeklyQi", "desc")
      .orderBy("weeklyValidSteps", "desc")
      .limit(50)
      .get();
    const myResp = await db.collection("weekly_rankings").doc(`${weekId}_${openid}`).get().catch(() => null);
    const myRow = myResp && myResp.data ? myResp.data : null;
    let myRank = 0;
    if (myRow) {
      const higherResp = await db
        .collection("weekly_rankings")
        .where({
          weekId,
          weeklyQi: _.gt(Number(myRow.weeklyQi) || 0),
        })
        .count();
      myRank = (Number(higherResp.total) || 0) + 1;
    }

    return {
      success: true,
      data: formatLeaderboard(resp.data || [], openid, limit, Date.now(), myRow, myRank),
    };
  } catch (err) {
    return {
      success: false,
      errMsg: err.message || String(err),
    };
  }
};
