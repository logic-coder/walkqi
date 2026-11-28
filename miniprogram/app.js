let localConfig = {};
try {
  localConfig = require("./config.local.js");
} catch (e) {
  // config.local.js 不存在时使用默认配置
}
const defaultConfig = require("./config.js");

App({
  globalData: {
    env: (localConfig && localConfig.env) || (defaultConfig && defaultConfig.env) || "",
  },

  onLaunch() {
    if (wx.getUpdateManager) {
      const manager = wx.getUpdateManager();
      manager.onUpdateReady(() => wx.showModal({ title: "新版本已准备好", content: "更新后可使用最新修行功能，是否现在重启？",
        success: (result) => { if (result.confirm) manager.applyUpdate(); } }));
    }
    if (!wx.cloud) {
      console.error("请使用基础库 2.2.3 或以上版本以使用云开发能力");
      return;
    }

    if (!this.globalData.env) {
      console.warn("请先在 miniprogram/app.js 中填写云开发环境 ID");
      return;
    }

    try {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true,
      });
    } catch (e) {
      console.error("云开发初始化失败", e);
    }
  },
});
