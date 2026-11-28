const RECENT_LOGS_CACHE_KEY = "recentLogsSnapshot";
const { formatFriendlyNumber } = require("../../utils/cultivation");
const { formatChinaDate } = require("../../utils/shared/date");

function todayKey() {
  return formatChinaDate(Date.now());
}

function buildLogViews(items = []) {
  return items.map((item) => {
    const shortDate = /^\d{4}-\d{2}-\d{2}$/.test(item.date || "") ? item.date.slice(5).replace("-", "/") : "--";
    const relativeLabel = ["今天", "昨天"].includes(item.dateLabel) ? item.dateLabel : "";
    return {
      ...item,
      displayDateLabel: relativeLabel || shortDate,
      displayShortDate: relativeLabel ? shortDate : "",
      recovered: item.source === "recovered",
      displayRawSteps: formatFriendlyNumber(item.rawSteps),
      displayQiGained: formatFriendlyNumber(item.qiGained),
      displayBaseQi: formatFriendlyNumber(Number(item.baseQi) || Number(item.qiGained) || 0),
      hasRareBonusQi: Number(item.rareBonusQi) > 0,
      hasNormalTechniqueRewardQi: Number(item.normalTechniqueRewardQi) > 0,
      hasSmallCycleRewardQi: Number(item.smallCycleRewardQi) > 0,
      hasEncounterQi: Number(item.encounterQi) > 0,
      hasEncounter: Boolean(item.encounter),
      encounterTitle: item.encounter ? item.encounter.title : "",
    };
  });
}

Page({
  data: {
    cloudReady: false,
    cloudNotReady: true,
    loading: false,
    logs: [],
    hasLogs: false,
    showLoadingLogs: false,
    showEmptyLogs: false,
  },

  onShow() {
    this.checkCloudReady();
    this.restoreCachedLogs();
    if (this.data.cloudReady) {
      this.loadLogs();
    }
  },

  checkCloudReady() {
    const app = getApp();
    const cloudReady = Boolean(wx.cloud && app.globalData.env);
    this.setData({ cloudReady, cloudNotReady: !cloudReady });
    return cloudReady;
  },

  async loadLogs() {
    this.setData({ loading: true, showLoadingLogs: !this.data.hasLogs });
    try {
      const resp = await wx.cloud.callFunction({
        name: "getRecentLogs",
        data: {
          days: 7,
        },
      });
      const result = resp.result || {};
      if (!result.success) {
        throw new Error(result.errMsg || "读取失败");
      }
      this.applyLogs(result.data || []);
    } catch (err) {
      wx.showToast({
        title: "读取记录失败",
        icon: "none",
      });
      console.error(err);
    } finally {
      this.setData({ loading: false, showLoadingLogs: false });
    }
  },

  applyLogs(items) {
    const logs = buildLogViews(items);
    const viewData = {
      logs,
      hasLogs: logs.length > 0,
      showLoadingLogs: false,
      showEmptyLogs: logs.length === 0,
    };
    this.setData(viewData);
    this.cacheLogs(viewData);
  },

  restoreCachedLogs() {
    const snapshot = wx.getStorageSync(RECENT_LOGS_CACHE_KEY);
    if (!snapshot || snapshot.date !== todayKey() || !snapshot.data) return;
    this.setData({ ...snapshot.data, logs: buildLogViews(snapshot.data.logs || []) });
  },

  cacheLogs(viewData) {
    wx.setStorageSync(RECENT_LOGS_CACHE_KEY, {
      date: todayKey(),
      data: viewData,
    });
  },
});
