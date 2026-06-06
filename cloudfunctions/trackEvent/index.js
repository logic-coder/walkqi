const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();

const ALLOWED_EVENTS = [
  "open_home",
  "click_sync_steps",
  "sync_steps_success",
  "sync_steps_fail",
  "cultivate_success",
  "generate_share_card",
  "share_intent",
  "share_visit",
];

function formatChinaDate(time = Date.now()) {
  return new Date(time + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function cleanMetadata(metadata = {}) {
  const safe = {};
  const source = metadata && typeof metadata === "object" ? metadata : {};
  for (const key of Object.keys(source).slice(0, 16)) {
    const value = source[key];
    if (typeof value === "string") {
      safe[key] = value.slice(0, 120);
    } else if (typeof value === "number" && Number.isFinite(value)) {
      safe[key] = value;
    } else if (typeof value === "boolean") {
      safe[key] = value;
    }
  }
  return safe;
}

async function ensureCollection(name) {
  try {
    await db.createCollection(name);
  } catch (err) {
    // Existing collections throw; that state is fine for analytics.
  }
}

exports.main = async (event = {}) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const eventName = String(event.eventName || "");

    if (!openid) {
      return { success: false, errMsg: "未获取到 openid" };
    }
    if (!ALLOWED_EVENTS.includes(eventName)) {
      return { success: false, errMsg: "未知埋点事件" };
    }

    await ensureCollection("analytics_events");
    await db.collection("analytics_events").add({
      data: {
        openid,
        eventName,
        date: formatChinaDate(),
        page: String(event.page || "").slice(0, 80),
        scene: String(event.scene || "").slice(0, 40),
        metadata: cleanMetadata(event.metadata),
        createdAt: db.serverDate(),
      },
    });

    return { success: true };
  } catch (err) {
    return {
      success: false,
      errMsg: err.message || String(err),
    };
  }
};
