const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

function formatChinaDate(time = Date.now()) {
  return new Date(time + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function getStepDate(item) {
  if (!item || !item.timestamp) return "";
  return formatChinaDate(Number(item.timestamp) * 1000);
}

function findStepInfoList(input, depth = 0) {
  if (!input || depth > 5) return null;
  if (Array.isArray(input)) {
    const maybeSteps = input.every((item) => item && Object.prototype.hasOwnProperty.call(item, "step"));
    return maybeSteps ? input : null;
  }
  if (typeof input !== "object") return null;
  if (Array.isArray(input.stepInfoList)) return input.stepInfoList;

  const priorityKeys = ["data", "weRunData", "cloudData", "result"];
  for (let i = 0; i < priorityKeys.length; i += 1) {
    const found = findStepInfoList(input[priorityKeys[i]], depth + 1);
    if (found) return found;
  }

  const keys = Object.keys(input);
  for (let i = 0; i < keys.length; i += 1) {
    if (priorityKeys.includes(keys[i])) continue;
    const found = findStepInfoList(input[keys[i]], depth + 1);
    if (found) return found;
  }
  return null;
}

function describeShape(input) {
  if (!input || typeof input !== "object") return String(typeof input);
  const keys = Object.keys(input).slice(0, 10);
  const dataKeys = input.data && typeof input.data === "object" ? Object.keys(input.data).slice(0, 10) : [];
  return JSON.stringify({ keys, dataKeys });
}

exports.main = async (event) => {
  try {
    const stepInfoList = findStepInfoList(event) || [];

    if (!Array.isArray(stepInfoList) || stepInfoList.length === 0) {
      return {
        success: false,
        errMsg: `未读取到微信运动步数，请确认已授权微信运动并已重新部署 syncWeRunData。数据结构：${describeShape(event)}`,
      };
    }

    const today = formatChinaDate();
    const todayItem = stepInfoList.find((item) => getStepDate(item) === today);
    if (!todayItem) {
      return {
        success: false,
        errMsg: "微信运动数据中没有今日步数，请稍后重试。",
      };
    }
    const rawSteps = Math.max(Number(todayItem.step) || 0, 0);

    return {
      success: true,
      date: today,
      rawSteps,
    };
  } catch (err) {
    return {
      success: false,
      errMsg: err.message || String(err),
    };
  }
};
