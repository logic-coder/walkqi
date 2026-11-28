const cloud = require("wx-server-sdk");
const { ensureUser, readOptional } = require("./shared/persistence");
const { buildProfile } = require("./shared/profile");
const { formatChinaDate } = require("./shared/date");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
exports.main = async () => {
  try {
    const openid = cloud.getWXContext().OPENID;
    if (!openid) return { success: false, errMsg: "请重新打开小程序后重试" };
    await ensureUser(db, openid);
    const now = Date.now();
    const data = await db.runTransaction(async (tx) => {
      const user = await readOptional(tx, "users", openid);
      const record = await readOptional(tx, "daily_steps", `${openid}_${formatChinaDate(now)}`);
      return buildProfile(user, record, openid, now);
    });
    return { success: true, data };
  } catch (error) {
    console.error("getProfile failed", error);
    return { success: false, errMsg: "暂时无法读取修行状态，请稍后重试。" };
  }
};
