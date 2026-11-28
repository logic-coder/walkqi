const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();
const { publicDaily } = require("./shared/profile");

function formatChinaDate(time = Date.now()) {
  return new Date(time + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function dateLabel(date) {
  const today = formatChinaDate();
  const yesterday = formatChinaDate(Date.now() - 24 * 60 * 60 * 1000);
  if (date === today) return "今天";
  if (date === yesterday) return "昨天";
  return date.slice(5);
}

async function ensureCollection(name) {
  try {
    await db.createCollection(name);
  } catch (err) {
    // Existing collections throw; that state is fine for this MVP.
  }
}

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const days = Math.min(Math.max(Number(event.days) || 7, 1), 30);

    if (!openid) {
      return { success: false, errMsg: "未获取到 openid" };
    }

    await ensureCollection("daily_steps");

    const resp = await db
      .collection("daily_steps")
      .where({ openid })
      .orderBy("date", "desc")
      .limit(days)
      .get();

    return {
      success: true,
      data: (resp.data || []).map((item) => ({
        ...publicDaily(item),
        dateLabel: dateLabel(item.date),
        baseQi: Number(item.baseQi) || Number(item.qiGained) || 0,
        rareBonusQi: Number(item.rareBonusQi) || 0,
        normalTechniqueRewardQi: Number(item.normalTechniqueRewardQi) || 0,
        smallCycleRewardQi: Number(item.smallCycleRewardQi) || 0,
        encounterQi: Number(item.encounterQi) || 0,
        fragmentsGained: Number(item.fragmentsGained) || 0,
      })),
    };
  } catch (err) {
    return {
      success: false,
      errMsg: err.message || String(err),
    };
  }
};
