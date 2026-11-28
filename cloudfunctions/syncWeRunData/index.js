const cloud = require("wx-server-sdk");
const { readVerifiedSteps } = require("./shared/weRun");
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
exports.main = async (event = {}) => {
  try {
    const result = await readVerifiedSteps(cloud, event);
    return { success: true, date: result.today, rawSteps: result.days[result.today] ?? null, yesterdaySteps: result.days[result.yesterday] ?? null };
  } catch (error) {
    console.error("syncWeRunData failed", error);
    return { success: false, errCode: error.code || "WERUN_DATA_UNAVAILABLE", errMsg: error.code === "CLIENT_UPDATE_REQUIRED" ? error.message : "暂未读取到微信运动步数，请稍后重试。" };
  }
};
