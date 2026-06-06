const SHARE_COVER_IMAGE = "/images/share-cover.png";
const SHARE_TITLE_DEFAULT = "今日步数，炼成修为";

/**
 * 构建好友分享标题
 * 合规原则：真实反映用户数据，不夸大、不误导、不诱导点击
 * 调性：修仙叙事、温暖邀请感、有趣不挑衅
 */
function buildShareTitle(opts = {}) {
  const { steps, qi, realm, streakDays, highlightType } = opts;
  const stepsDisplay = steps || "--";
  const qiDisplay = qi || "--";
  const realmName = realm || "炼气一层";
  const days = Number(streakDays) || 0;

  // 高光时刻：突出成就，用温暖的语言
  if (highlightType === "realm_up") {
    return `突破到${realmName}了！修行第${days}天`;
  }
  if (highlightType === "technique_complete") {
    return `心法修成！已连续修行${days}天`;
  }
  if (highlightType === "encounter") {
    return `今日偶遇奇遇，修行第${days}天`;
  }
  if (highlightType === "title_unlock") {
    return `获得「${realmName}」称号，道友请留步`;
  }

  // 普通日常：用修仙语言包装，有趣不比较
  if (steps && steps !== "0" && qi && qi !== "0") {
    // 用"炼出"代替"→"，更有修仙感
    return `今日${stepsDisplay}步，炼出${qiDisplay}修为`;
  }
  if (realm && realm !== "炼气一层") {
    return `当前境界：${realmName}，道友一同修行`;
  }
  return `今日修行中，道友一同前行`;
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
    return `连续修行${days}天，境界：${realmName}`;
  }
  return `今日修行，境界：${realmName}`;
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
