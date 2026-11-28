const { formatChinaDate, addDays } = require("./date");
function error(code, message) { return Object.assign(new Error(message), { code }); }
async function readVerifiedSteps(cloud, event, now = Date.now()) {
  if (typeof event?.cloudID !== "string" || !event.cloudID || event.cloudID.length > 512) {
    throw error("CLIENT_UPDATE_REQUIRED", "请更新小程序后再同步步数");
  }
  // getOpenData resolves the opaque credential in the caller's WeChat context.
  // Never accept an event-provided plaintext step list or a caller-supplied openid.
  let response;
  try { response = await cloud.getOpenData({ list: [event.cloudID] }); }
  catch (_) { throw error("WERUN_DATA_UNAVAILABLE", "暂未读取到微信运动步数，请稍后重试。"); }
  const entry = response?.list?.[0];
  const payload = Array.isArray(entry?.stepInfoList) ? entry : entry?.data;
  const context = cloud.getWXContext();
  if (!context.OPENID || !entry || (entry.cloudID && entry.cloudID !== event.cloudID) || (entry.errCode && entry.errCode !== 0)
    || !Array.isArray(payload?.stepInfoList)
    || (payload.watermark?.appid && payload.watermark.appid !== context.APPID)
    || (payload.openid && payload.openid !== context.OPENID)) {
    throw error("WERUN_DATA_UNAVAILABLE", "暂未读取到微信运动步数，请稍后重试。");
  }
  const today = formatChinaDate(now);
  const yesterday = addDays(today, -1);
  const days = {};
  for (const item of payload.stepInfoList) {
    if (!Number.isSafeInteger(item?.timestamp) || item.timestamp <= 0 || !Number.isSafeInteger(item.step) || item.step < 0) continue;
    const date = formatChinaDate(item.timestamp * 1000);
    if (date !== today && date !== yesterday) continue;
    if (days[date] !== undefined) throw error("WERUN_DATA_UNAVAILABLE", "微信运动数据暂不可用，请稍后重试。");
    days[date] = item.step;
  }
  if (!Object.keys(days).length) throw error("WERUN_DATA_UNAVAILABLE", "暂未读取到微信运动步数，请稍后重试。");
  return { today, yesterday, days };
}
module.exports = { readVerifiedSteps };
