const SHARE_COVER_IMAGE = "/images/share-cover.png";
const SHARE_TITLE_DEFAULT = "今日步数，炼成修为";

/**
 * 高光类型 → 文案映射（单一数据源，避免三处各自维护）
 */
const HIGHLIGHT_PHRASES = {
  realm_up: {
    appMessage: (opts) => `突破到${opts.realmName}了！修行第${opts.days}天`,
    timeline: (opts) => `连续修行${opts.days}天，突破到${opts.realmName}！`,
    guidance: "突破新境界，可分享给道友见证",
  },
  technique_complete: {
    appMessage: (opts) => `心法修成！已连续修行${opts.days}天`,
    timeline: (opts) => `心法修成！连续修行${opts.days}天`,
    guidance: "心法修成，可分享给道友一览",
  },
  encounter: {
    appMessage: (opts) => `今日偶遇奇遇，修行第${opts.days}天`,
    timeline: (opts) => `修行第${opts.days}天，触发奇遇！`,
    guidance: "触发奇遇，可分享给道友同乐",
  },
  title_unlock: {
    appMessage: (opts) => `获得「${opts.realmName}」称号，道友请留步`,
    timeline: null,
    guidance: "获得新称号，可分享给道友展示",
  },
};

function normalizeShareOpts(opts = {}) {
  return {
    steps: opts.steps || "--",
    qi: opts.qi || "--",
    realmName: opts.realm || "炼气一层",
    days: Number(opts.streakDays) || 0,
  };
}

/**
 * 构建好友分享标题
 * 合规原则：真实反映用户数据，不夸大、不误导、不诱导点击
 */
function buildShareTitle(opts = {}) {
  const { steps, qi, realmName, days } = normalizeShareOpts(opts);
  const phrases = HIGHLIGHT_PHRASES[opts.highlightType];
  if (phrases && phrases.appMessage) {
    return phrases.appMessage({ realmName, days });
  }
  if (steps !== "--" && qi !== "--") {
    return `今日${steps}步，炼出${qi}修为`;
  }
  if (opts.realm && opts.realm !== "炼气一层") {
    return `当前境界：${realmName}，道友一同修行`;
  }
  return `今日修行中，道友一同前行`;
}

/**
 * 构建朋友圈分享标题
 */
function buildTimelineTitle(opts = {}) {
  const { realmName, days } = normalizeShareOpts(opts);
  const phrases = HIGHLIGHT_PHRASES[opts.highlightType];
  if (phrases && phrases.timeline) {
    return phrases.timeline({ realmName, days });
  }
  if (phrases && phrases.appMessage) {
    return phrases.appMessage({ realmName, days });
  }
  if (days >= 3) {
    return `连续修行${days}天，境界：${realmName}`;
  }
  return `今日修行，境界：${realmName}`;
}

/**
 * 获取高光时刻分享引导文案（单一数据源，供页面调用）
 */
function getShareGuidance(highlightType) {
  const phrases = HIGHLIGHT_PHRASES[highlightType];
  return (phrases && phrases.guidance) || "今日修行完成，可分享给道友";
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
  HIGHLIGHT_PHRASES,
  getShareGuidance,
  buildShareTitle,
  buildTimelineTitle,
  buildAppMessageShare,
  buildTimelineShare,
};
