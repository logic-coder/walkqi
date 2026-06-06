const SHARE_COVER_IMAGE = "/images/share-cover.png";
const SHARE_TITLE_DEFAULT = "今日步数，炼成修为";

/**
 * 构建好友分享标题
 * 合规原则：真实反映用户数据，不夸大、不误导、不诱导点击
 */
function buildShareTitle(opts = {}) {
  const { steps, qi, realm, streakDays, highlightType } = opts;
  const stepsDisplay = steps || "--";
  const qiDisplay = qi || "--";
  const realmName = realm || "炼气一层";
  const days = Number(streakDays) || 0;

  // 高光时刻用更有成就感的文案
  if (highlightType === "realm_up") {
    return `突破到${realmName}！修行第${days}天`;
  }
  if (highlightType === "technique_complete") {
    return `心法修成！修行第${days}天`;
  }
  if (highlightType === "encounter") {
    return `今日奇遇！修行第${days}天`;
  }
  if (highlightType === "title_unlock") {
    return `获得新称号！当前境界：${realmName}`;
  }

  // 普通日常分享：用真实数据 + 轻互动提问
  if (steps && steps !== "0") {
    return `今日${stepsDisplay}步 → ${qiDisplay}修为，你今天走了多少？`;
  }
  return `走路修仙中，当前境界：${realmName}`;
}

/**
 * 构建朋友圈分享标题
 * 朋友圈无 path 跳转，文案以展示成就为主
 */
function buildTimelineTitle(opts = {}) {
  const { steps, qi, realm, streakDays, highlightType } = opts;
  const realmName = realm || "炼气一层";
  const days = Number(streakDays) || 0;

  if (highlightType === "realm_up") {
    return `连续修行${days}天，突破到${realmName}！`;
  }
  if (highlightType === "technique_complete") {
    return `心法修成！连续修行${days}天`;
  }
  if (highlightType === "encounter") {
    return `修行第${days}天，触发奇遇！`;
  }
  if (days >= 3) {
    return `连续修行${days}天，当前境界：${realmName}`;
  }
  return `走路修仙，当前境界：${realmName}`;
}

function normalizeShareSource(shareSource) {
  return String(shareSource || "home").replace(/[^a-zA-Z0-9_-]/g, "");
}

function buildAppMessageShare(shareSource = "home", imageUrl = SHARE_COVER_IMAGE, opts = {}) {
  const source = normalizeShareSource(shareSource);
  return {
    title: buildShareTitle(opts),
    path: `/pages/index/index?fromShare=1&shareSource=${source}`,
    imageUrl: imageUrl || SHARE_COVER_IMAGE,
  };
}

function buildTimelineShare(shareSource = "timeline", imageUrl = SHARE_COVER_IMAGE, opts = {}) {
  const source = normalizeShareSource(shareSource);
  return {
    title: buildTimelineTitle(opts),
    query: `fromShare=1&shareSource=${source}`,
    imageUrl: imageUrl || SHARE_COVER_IMAGE,
  };
}

module.exports = {
  SHARE_COVER_IMAGE,
  SHARE_TITLE_DEFAULT,
  buildShareTitle,
  buildTimelineTitle,
  buildAppMessageShare,
  buildTimelineShare,
};
