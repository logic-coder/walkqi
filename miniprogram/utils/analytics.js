function canTrack() {
  const app = getApp();
  return Boolean(wx.cloud && app && app.globalData && app.globalData.env);
}

function trackEvent(eventName, metadata = {}, page = "") {
  if (!canTrack() || !eventName) return Promise.resolve();
  return wx.cloud.callFunction({
    name: "trackEvent",
    data: {
      eventName,
      page,
      metadata,
    },
  }).catch((err) => {
    console.warn("trackEvent failed", eventName, err);
  });
}

module.exports = {
  trackEvent,
};
