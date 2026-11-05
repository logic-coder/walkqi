Page({
  clearLocalData() {
    wx.showModal({
      title: "清除本地数据",
      content: "这会清除本机缓存的页面快照和今日步数卡信息，不会删除云数据库中的修行记录。",
      success: (res) => {
        if (!res.confirm) return;
        [
          "todayCultivation",
          "homeProfileSnapshot",
          "homeAutoSyncAttemptDate",
          "homeAutoSyncState",
          "recentLogsSnapshot",
          "realmProfileSnapshot",
        ].forEach((key) => wx.removeStorageSync(key));
        wx.showToast({
          title: "已清除",
          icon: "success",
        });
      },
    });
  },
});
