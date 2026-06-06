const SHARE_COVER_IMAGE = "/images/share-cover.png";
const SHARE_TITLE_DEFAULT = "今日步数，炼成修为";

function normalizeShareSource(shareSource) {
  return String(shareSource || "home").replace(/[^a-zA-Z0-9_-]/g, "");
}

function buildAppMessageShare(shareSource = "home", imageUrl = SHARE_COVER_IMAGE) {
  const source = normalizeShareSource(shareSource);
  return {
    title: SHARE_TITLE_DEFAULT,
    path: `/pages/index/index?fromShare=1&shareSource=${source}`,
    imageUrl: imageUrl || SHARE_COVER_IMAGE,
  };
}

function buildTimelineShare(shareSource = "timeline", imageUrl = SHARE_COVER_IMAGE) {
  const source = normalizeShareSource(shareSource);
  return {
    title: SHARE_TITLE_DEFAULT,
    query: `fromShare=1&shareSource=${source}`,
    imageUrl: imageUrl || SHARE_COVER_IMAGE,
  };
}

module.exports = {
  SHARE_COVER_IMAGE,
  SHARE_TITLE_DEFAULT,
  buildAppMessageShare,
  buildTimelineShare,
};
