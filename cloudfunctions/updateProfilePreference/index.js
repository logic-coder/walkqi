const cloud = require("wx-server-sdk");
const { readOptional } = require("./shared/persistence");
const { identityView, changeAlias } = require("./shared/identity");
const { TITLES, RARE_TECHNIQUES } = require("./shared/cultivationLogic");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
exports.main = async (event = {}) => {
  try {
    const openid = cloud.getWXContext().OPENID;
    if (!openid) return { success: false, errMsg: "请重新打开小程序后重试" };
    const now = Date.now();
    const data = await db.runTransaction(async (tx) => {
      const user = await readOptional(tx, "users", openid);
      if (!user) throw Object.assign(new Error("请先打开首页初始化修行资料"), { code: "PROFILE_NOT_READY" });
      let patch;
      if (event.type === "alias") {
        patch = changeAlias(user, { prefixId: event.prefixId, suffixId: event.suffixId }, now);
      } else if (event.type === "title" && TITLES.some((item) => item.id === event.id) && user.unlockedTitleIds?.includes(event.id)) {
        patch = { activeTitleId: event.id, profileVersion: (user.profileVersion || 0) + 1 };
      } else if (event.type === "rareTechnique" && RARE_TECHNIQUES.some((item) => item.id === event.id) && user.ownedRareTechniqueIds?.includes(event.id)) {
        patch = { activeRareTechniqueId: event.id, profileVersion: (user.profileVersion || 0) + 1 };
      } else throw Object.assign(new Error("尚未解锁或无效的选项"), { code: "INVALID_PREFERENCE" });
      if (Object.keys(patch).length) await tx.collection("users").doc(openid).update({ data: { ...patch, updatedAt: now } });
      return { ...patch, ...identityView({ ...user, ...patch }, openid) };
    });
    return { success: true, data };
  } catch (error) {
    console.error("updateProfilePreference failed", error);
    return { success: false, errCode: error.code || "PREFERENCE_UNAVAILABLE", errMsg: ["INVALID_ALIAS", "ALIAS_COOLDOWN", "INVALID_PREFERENCE", "PROFILE_NOT_READY"].includes(error.code) ? error.message : "暂时无法保存，请稍后重试。" };
  }
};
