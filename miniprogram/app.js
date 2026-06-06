App({
  globalData: {
    // Fill this with the CloudBase environment ID from WeChat DevTools.
    env: "walkqi-d9g10tv6xad9d161a",
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error("请使用基础库 2.2.3 或以上版本以使用云开发能力");
      return;
    }

    if (!this.globalData.env) {
      console.warn("请先在 miniprogram/app.js 中填写云开发环境 ID");
      return;
    }

    wx.cloud.init({
      env: this.globalData.env,
      traceUser: true,
    });
  },
});
