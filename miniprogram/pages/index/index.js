const { calcQi, formatFriendlyNumber, getRealmGroup, getRealmProgress } = require("../../utils/cultivation");
const { trackEvent } = require("../../utils/analytics");
const { buildAppMessageShare, buildTimelineShare } = require("../../utils/share");
const { buildQiBreakdown } = require("../../utils/qiBreakdown");

const HOME_PROFILE_CACHE_KEY = "homeProfileSnapshot";
const HOME_AUTO_SYNC_ATTEMPT_KEY = "homeAutoSyncAttemptDate";
const GENERIC_SYNC_RESULT_SUBTITLE = "今日步数，炼成修为";
const MAJOR_REALM_BREAKTHROUGH_SUBTITLES = {
  筑基: "根基初稳，心息沉定",
  结丹: "丹意初凝，灵气归炉",
  元婴: "灵台生光，神识初明",
  化神: "一念入微，天地回应",
  炼虚: "虚明在身，万象入怀",
  合体: "气合天地，行止成境",
  大乘: "道意临风，长路归心",
};
const DEFAULT_SYNC_RESULT_HIGHLIGHT = {
  type: "none",
  title: "",
  subtitle: GENERIC_SYNC_RESULT_SUBTITLE,
  metrics: {
    rawSteps: 0,
    rawStepsDisplay: "--",
    deltaQi: 0,
    deltaQiDisplay: "--",
    streakDays: 0,
    streakDaysDisplay: "--",
    currentRealm: "",
  },
  shareable: false,
};
const HEART_TIPS = [
  "心诀：今日一步，胜过空想千遍。",
  "心诀：行至微汗处，气息自归。",
  "心诀：不求疾行，但求不断。",
  "心诀：身动则心定。",
  "心诀：今日已行，便是入门。",
  "心诀：慢走也算数，回来就算数。",
];

function hashText(text) {
  let hash = 2166136261;
  const value = String(text || "");
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function formatHeartTip(tip) {
  return String(tip || "").replace(/^心诀：/, "");
}

function getRealmBreakthroughSubtitle(previousRealm, currentRealm) {
  const previousGroup = getRealmGroup(previousRealm);
  const currentGroup = getRealmGroup(currentRealm);
  if (!previousGroup || !currentGroup || previousGroup === currentGroup) {
    return GENERIC_SYNC_RESULT_SUBTITLE;
  }
  return MAJOR_REALM_BREAKTHROUGH_SUBTITLES[currentGroup] || GENERIC_SYNC_RESULT_SUBTITLE;
}

Page({
  data: {
    cloudReady: false,
    cloudNotReady: true,
    loading: false,
    syncDisabled: true,
    needsWeRunAuth: false,
    weRunAuthDenied: false,
    today: "",
    rawSteps: 0,
    validSteps: 0,
    validStepsDisplay: "--",
    qiGained: 0,
    qiGainedDisplay: "--",
    qiBreakdown: [],
    totalQi: 0,
    totalQiDisplay: "--",
    currentRealm: "炼气一层",
    streakDays: 0,
    streakDaysDisplay: "--",
    maxStreakDays: 0,
    maxStreakDaysDisplay: "--",
    activeTitleName: "未获称号",
    titleStripLabel: "当前称号",
    titleStripText: "未获称号",
    techniqueName: "步虚引气诀",
    techniqueTheme: "每日归来，步息不断",
    techniqueDay: 0,
    techniqueProgressText: "尚未开始",
    encounterTitle: "",
    encounterQi: 0,
    fragmentsGained: 0,
    synthesizedRareTechniqueName: "",
    progressPercent: 0,
    nextRealmName: "",
    remainingQi: 0,
    remainingQiDisplay: "--",
    limitTip: "",
    breathDots: [
      { day: 1, className: "breath-dot" },
      { day: 2, className: "breath-dot" },
      { day: 3, className: "breath-dot" },
      { day: 4, className: "breath-dot" },
      { day: 5, className: "breath-dot" },
      { day: 6, className: "breath-dot" },
      { day: 7, className: "breath-dot" },
    ],
    hasRemainingQi: false,
    hasEncounter: false,
    hasFragmentsGained: false,
    hasSynthesizedRareTechnique: false,
    hasLimitTip: false,
    actionZoneClass: "home-action-zone",
    syncResultHighlight: { ...DEFAULT_SYNC_RESULT_HIGHLIGHT },
    showSyncResultPanel: false,
    showAutoSyncTip: false,
  },

  onLoad(options = {}) {
    this.setToday();
    this.enableHomeShareMenu();
    this.restoreCachedProfile();
    this.checkCloudReady();
    this.trackShareVisit(options);
  },

  async onShow() {
    this.homeVisible = true;
    this.setToday();
    // 清理上一轮残留的启动期 timer，防止快速切换 tab 导致任务堆积
    if (this.openHomeTrackTimer) clearTimeout(this.openHomeTrackTimer);
    if (this.autoSyncTimer) clearTimeout(this.autoSyncTimer);

    // 首页埋点延后，避免抢占启动期云函数资源
    this.openHomeTrackTimer = setTimeout(() => {
      trackEvent("open_home", {}, "pages/index/index");
      this.openHomeTrackTimer = null;
    }, 1500);

    if (this.data.cloudReady && !this.data.loading) {
      this.profileLoadTask = this.loadProfile();
      await this.profileLoadTask;
      if (!this.homeVisible) return;
      // 自动同步延后，先显示缓存/资料，再后台同步
      this.autoSyncTimer = setTimeout(() => {
        this.tryAutoSyncOnOpen();
        this.autoSyncTimer = null;
      }, 600);
    }
  },

  onHide() {
    this.homeVisible = false;
    this.clearQiTitleTimer();
    if (this.openHomeTrackTimer) clearTimeout(this.openHomeTrackTimer);
    if (this.autoSyncTimer) clearTimeout(this.autoSyncTimer);
  },

  onUnload() {
    this.homeVisible = false;
    this.clearQiTitleTimer();
    if (this.openHomeTrackTimer) clearTimeout(this.openHomeTrackTimer);
    if (this.autoSyncTimer) clearTimeout(this.autoSyncTimer);
  },

  enableHomeShareMenu() {
    if (!wx.showShareMenu) return;
    wx.showShareMenu({
      withShareTicket: false,
      menus: ["shareAppMessage", "shareTimeline"],
    });
  },

  onShareAppMessage(options = {}) {
    trackEvent("share_intent", {
      shareSource: "home",
      triggerSource: options.from || "menu",
    }, "pages/index/index");
    return buildAppMessageShare("home");
  },

  onShareTimeline() {
    trackEvent("share_intent", {
      shareSource: "timeline",
      triggerSource: "timeline",
    }, "pages/index/index");
    return buildTimelineShare("timeline");
  },

  trackShareVisit(options = {}) {
    if (options.fromShare === "1") {
      trackEvent("share_visit", {
        shareSource: options.shareSource || "",
      }, "pages/index/index");
    }
  },

  setToday() {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    this.setData({ today });
  },

  checkCloudReady() {
    const app = getApp();
    const cloudReady = Boolean(wx.cloud && app.globalData.env);
    this.setData({
      cloudReady,
      cloudNotReady: !cloudReady,
      syncDisabled: this.data.loading || !cloudReady,
    });
    if (!cloudReady) {
      wx.showModal({
        title: "需要配置云开发",
        content: "请先在 miniprogram/app.js 中填写云开发环境 ID，并在微信开发者工具中开通云开发。",
        showCancel: false,
      });
      return false;
    }
    return true;
  },

  async loadProfile() {
    if (!this.checkCloudReady()) return;
    this.setData({ loading: true, syncDisabled: true });
    try {
      const resp = await wx.cloud.callFunction({
        name: "getProfile",
        data: {},
      });
      const result = resp.result || {};
      if (!result.success) {
        throw new Error(result.errMsg || "读取失败");
      }
      this.applyProfile(result.data || {});
    } catch (err) {
      wx.showToast({
        title: "读取修行状态失败",
        icon: "none",
      });
      console.error(err);
    } finally {
      this.setData({ loading: false, syncDisabled: !this.data.cloudReady });
    }
  },

  applyProfile(profile) {
    const todayRecord = profile.todayRecord || {};
    const totalQi = Number(profile.totalQi) || 0;
    const progress = getRealmProgress(totalQi);
    const rawSteps = Number(todayRecord.rawSteps) || 0;
    const validSteps = Number(todayRecord.validSteps) || Math.min(rawSteps, 20000);
    const qiGained = Number(todayRecord.qiGained) || (profile.todayCultivated ? calcQi(validSteps) : 0);
    const currentTechnique = profile.currentTechnique || {};
    const techniqueDay = Number(currentTechnique.day || profile.normalTechniqueDay) || 0;
    const activeTitle = profile.activeTitle || null;
    const encounter = todayRecord.encounter || null;
    const synthesizedRareTechniqueName = this.findRareTechniqueName(profile, todayRecord.synthesizedRareTechniqueId);
    const limitTip = rawSteps > 20000 ? "今日肉身承载已达上限，多余灵气散入天地。" : "";

    const viewData = {
      rawSteps,
      validSteps,
      validStepsDisplay: formatFriendlyNumber(validSteps),
      qiGained,
      qiGainedDisplay: formatFriendlyNumber(qiGained),
      qiBreakdown: buildQiBreakdown(todayRecord),
      totalQi,
      totalQiDisplay: formatFriendlyNumber(totalQi),
      currentRealm: profile.currentRealm || progress.current.name,
      streakDays: Number(profile.streakDays) || 0,
      streakDaysDisplay: String(Number(profile.streakDays) || 0),
      maxStreakDays: Number(profile.maxStreakDays) || 0,
      maxStreakDaysDisplay: String(Number(profile.maxStreakDays) || 0),
      activeTitleName: activeTitle ? activeTitle.name : "未获称号",
      titleStripLabel: "当前称号",
      titleStripText: activeTitle ? activeTitle.name : "未获称号",
      techniqueName: currentTechnique.name || "步虚引气诀",
      techniqueTheme: currentTechnique.theme || "每日归来，步息不断",
      techniqueDay,
      techniqueProgressText: techniqueDay >= 7 ? "已修成" : `第 ${techniqueDay || 0}/7 日`,
      encounterTitle: encounter ? encounter.title : "",
      encounterQi: Number(todayRecord.encounterQi) || 0,
      fragmentsGained: Number(todayRecord.fragmentsGained) || 0,
      synthesizedRareTechniqueName,
      progressPercent: progress.percent,
      nextRealmName: progress.next ? progress.next.name : "已达当前最高境界",
      remainingQi: progress.remainingQi,
      remainingQiDisplay: formatFriendlyNumber(progress.remainingQi),
      hasRemainingQi: progress.remainingQi > 0,
      breathDots: this.buildBreathDots(techniqueDay),
      hasEncounter: Boolean(encounter),
      actionZoneClass: encounter ? "home-action-zone home-action-zone--with-encounter" : "home-action-zone",
      hasFragmentsGained: Number(todayRecord.fragmentsGained) > 0,
      hasSynthesizedRareTechnique: Boolean(synthesizedRareTechniqueName),
      limitTip,
      hasLimitTip: Boolean(limitTip),
    };

    this.setData(viewData);
    this.cacheHomeProfile(viewData);
  },

  restoreCachedProfile() {
    const snapshot = wx.getStorageSync(HOME_PROFILE_CACHE_KEY);
    if (!snapshot || snapshot.date !== this.data.today || !snapshot.data) return;
    this.setData(snapshot.data);
  },

  cacheHomeProfile(viewData) {
    wx.setStorageSync(HOME_PROFILE_CACHE_KEY, {
      date: this.data.today,
      data: viewData,
    });
  },

  async tryAutoSyncOnOpen() {
    if (!this.data.cloudReady || this.data.loading || !this.data.today) return;
    const authRevision = this.authRevision;
    let authSetting;
    try {
      const setting = await new Promise((resolve, reject) => {
        wx.getSetting({ success: resolve, fail: reject });
      });
      authSetting = setting.authSetting || {};
    } catch (err) {
      console.error("读取微信运动授权状态失败", err);
      return;
    }
    // 用户可能已手动同步、修改授权或离开首页，不让旧查询覆盖新状态。
    if (authRevision !== this.authRevision || this.data.loading || this.homeVisible === false) return;
    const authorized = authSetting["scope.werun"];
    this.setWeRunAuthorization(authorized);
    if (authorized !== true) return;
    const lastAttemptDate = wx.getStorageSync(HOME_AUTO_SYNC_ATTEMPT_KEY);
    if (lastAttemptDate === this.data.today) return;
    wx.setStorageSync(HOME_AUTO_SYNC_ATTEMPT_KEY, this.data.today);
    await this.syncAndCultivate({
      syncSource: "auto",
      showLoading: false,
      showToast: false,
      showErrorModal: false,
    });
  },

  setWeRunAuthorization(authorized) {
    this.authRevision = (this.authRevision || 0) + 1;
    this.setData({
      needsWeRunAuth: authorized !== true,
      weRunAuthDenied: authorized === false,
    });
  },

  async onWeRunSettingsChanged(event) {
    const authSetting = event.detail && event.detail.authSetting;
    if (!authSetting) return;
    this.setWeRunAuthorization(authSetting["scope.werun"]);
    if (authSetting["scope.werun"] !== true) return;
    // 返回首页可能正在刷新资料，等刷新完成再炼化，避免被 loading 拦截。
    await this.profileLoadTask;
    if (this.autoSyncTimer) clearTimeout(this.autoSyncTimer);
    await this.syncAndCultivate();
  },

  buildBreathDots(techniqueDay) {
    const activeDay = Math.max(Number(techniqueDay) || 0, 0);
    return [1, 2, 3, 4, 5, 6, 7].map((day) => ({
      day,
      className: activeDay >= day ? "breath-dot active" : "breath-dot",
    }));
  },

  findRareTechniqueName(profile, rareTechniqueId) {
    if (!rareTechniqueId) return "";
    const catalogs = profile.catalogs || {};
    const rareTechniques = catalogs.rareTechniques || [];
    const found = rareTechniques.find((item) => item.id === rareTechniqueId);
    return found ? found.name : "";
  },

  buildSyncResultHighlight({ previousView, cultivateResult, rawSteps, syncSource }) {
    const titleUnlockedIds = Array.isArray(cultivateResult.titleUnlockedIds) ? cultivateResult.titleUnlockedIds : [];
    const deltaQi = Number(cultivateResult.deltaQi) || 0;
    const metrics = {
      rawSteps: this.data.validSteps,
      rawStepsDisplay: this.data.validStepsDisplay,
      deltaQi,
      deltaQiDisplay: formatFriendlyNumber(deltaQi),
      streakDays: this.data.streakDays,
      streakDaysDisplay: this.data.streakDaysDisplay,
      currentRealm: this.data.currentRealm,
    };
    const base = {
      ...DEFAULT_SYNC_RESULT_HIGHLIGHT,
      subtitle: GENERIC_SYNC_RESULT_SUBTITLE,
      metrics,
    };

    if (previousView.currentRealm !== this.data.currentRealm) {
      return {
        ...base,
        type: "realm_up",
        title: `突破到${this.data.currentRealm}`,
        subtitle: getRealmBreakthroughSubtitle(previousView.currentRealm, this.data.currentRealm),
        shareable: true,
      };
    }
    if (titleUnlockedIds.length > 0) {
      return {
        ...base,
        type: "title_unlock",
        title: `获得称号：${this.data.activeTitleName}`,
        shareable: true,
      };
    }
    if (previousView.techniqueDay < 7 && this.data.techniqueDay >= 7) {
      return {
        ...base,
        type: "technique_complete",
        title: `${this.data.techniqueName}已修成`,
        shareable: true,
      };
    }
    if (!previousView.hasEncounter && this.data.hasEncounter) {
      return {
        ...base,
        type: "encounter",
        title: `今日奇遇：${this.data.encounterTitle}`,
        shareable: true,
      };
    }
    if (deltaQi > 0 || rawSteps > 0) {
      return {
        ...base,
        type: "steps",
        title: "今日炼化完成",
        shareable: false,
      };
    }
    return base;
  },

  showSyncResultFeedback(highlight, syncSource) {
    if (syncSource === "auto") {
      this.setData({
        syncResultHighlight: highlight,
        showAutoSyncTip: highlight.shareable,
        showSyncResultPanel: false,
      });
      return;
    }
    this.setData({
      syncResultHighlight: highlight,
      showSyncResultPanel: highlight.shareable,
      showAutoSyncTip: false,
    });
  },

  dismissSyncResult() {
    this.setData({
      showSyncResultPanel: false,
      showAutoSyncTip: false,
    });
  },

  clearQiTitleTimer() {
    if (!this.qiTitleTimer) return;
    clearTimeout(this.qiTitleTimer);
    this.qiTitleTimer = null;
  },

  tapQiSeal() {
    this.qiTipCount = Math.max(Number(this.qiTipCount) || 0, 0) + 1;
    const index = hashText(`${this.data.today}:${this.qiTipCount}:${this.data.qiGained}`) % HEART_TIPS.length;

    this.setData({
      titleStripLabel: "心诀",
      titleStripText: formatHeartTip(HEART_TIPS[index]),
    });

    this.clearQiTitleTimer();
    this.qiTitleTimer = setTimeout(() => {
      this.setData({
        titleStripLabel: "当前称号",
        titleStripText: this.data.activeTitleName,
      });
      this.qiTitleTimer = null;
    }, 2200);
  },

  async syncAndCultivate(options = {}) {
    if (!this.checkCloudReady() || this.data.loading) return;
    const syncSource = options.syncSource || "manual";
    const isManualSync = syncSource === "manual";
    const shouldShowLoading = options.showLoading !== false;
    const shouldShowToast = options.showToast !== false;
    if (isManualSync) {
      trackEvent("click_sync_steps", {}, "pages/index/index");
    }
    const previousView = {
      currentRealm: this.data.currentRealm,
      techniqueDay: this.data.techniqueDay,
      hasEncounter: this.data.hasEncounter,
    };
    this.setData({
      loading: true,
      syncDisabled: true,
      limitTip: "",
      hasLimitTip: false,
      showSyncResultPanel: false,
      showAutoSyncTip: false,
    });
    if (shouldShowLoading) {
      wx.showLoading({
        title: "炼化中...",
        mask: true,
      });
    }

    try {
      const weRun = await this.getWeRunData();
      this.setWeRunAuthorization(true);
      const cloudID = weRun.cloudID || weRun.cloudId;
      if (!cloudID) {
        throw new Error("暂未读取到微信运动步数，请稍后重试。");
      }

      const syncResp = await wx.cloud.callFunction({
        name: "syncWeRunData",
        data: {
          weRunData: wx.cloud.CloudID(cloudID),
        },
      });
      const syncResult = syncResp.result || {};
      if (!syncResult.success) {
        throw new Error(syncResult.errMsg || "同步步数失败");
      }

      const rawSteps = Number(syncResult.rawSteps) || 0;
      trackEvent("sync_steps_success", {
        rawSteps,
        syncSource,
      }, "pages/index/index");
      const cultivateResp = await wx.cloud.callFunction({
        name: "cultivateToday",
        data: {
          rawSteps,
        },
      });
      const cultivateResult = cultivateResp.result || {};
      if (!cultivateResult.success) {
        throw new Error(cultivateResult.errMsg || "炼化失败");
      }

      trackEvent("cultivate_success", {
        deltaQi: Number(cultivateResult.deltaQi) || 0,
        deltaSteps: Number(cultivateResult.deltaSteps) || 0,
        overLimit: Boolean(cultivateResult.overLimit),
        syncSource,
      }, "pages/index/index");
      this.applyProfile(cultivateResult.data || {});
      wx.setStorageSync(HOME_AUTO_SYNC_ATTEMPT_KEY, this.data.today);
      const highlight = this.buildSyncResultHighlight({
        previousView,
        cultivateResult,
        rawSteps,
        syncSource,
      });
      this.showSyncResultFeedback(highlight, syncSource);
      this.saveShareSnapshot();

      const deltaQi = Number(cultivateResult.deltaQi) || 0;
      const toastTitle = deltaQi > 0
        ? `新增炼化 ${formatFriendlyNumber(deltaQi)}`
        : (cultivateResult.overLimit ? "已达上限" : "修为不变");

      if (shouldShowLoading) {
        wx.hideLoading();
      }
      if (shouldShowToast) {
        wx.showToast({
          title: toastTitle,
          icon: "success",
        });
      }
    } catch (err) {
      if (shouldShowLoading) {
        wx.hideLoading();
      }
      trackEvent("sync_steps_fail", {
        reason: err && err.errMsg ? err.errMsg : String(err && err.message ? err.message : err),
        syncSource,
      }, "pages/index/index");
      this.handleSyncError(err, {
        showModal: options.showErrorModal !== false,
      });
    } finally {
      if (shouldShowLoading) {
        wx.hideLoading();
      }
      this.setData({ loading: false, syncDisabled: !this.data.cloudReady });
    }
  },

  getWeRunData() {
    return new Promise((resolve, reject) => {
      wx.getWeRunData({
        success: resolve,
        fail: (err) => {
          const errMsg = (err && err.errMsg) || String(err);
          if (/auth deny|auth denied|authorize.*(?:deny|denied)|微信运动未授权/i.test(errMsg)) {
            const authError = new Error("微信运动未授权");
            authError.code = "WERUN_AUTH_DENIED";
            reject(authError);
          } else {
            console.error("获取微信运动数据失败", err);
            reject(new Error("暂未读取到微信运动步数，请稍后重试。"));
          }
        },
      });
    });
  },

  handleSyncError(err, options = {}) {
    const message = err && err.errMsg ? err.errMsg : String(err && err.message ? err.message : err);
    const needsAuth = Boolean(err && err.code === "WERUN_AUTH_DENIED") || message === "微信运动未授权";
    if (needsAuth) this.setWeRunAuthorization(false);
    if (options.showModal === false) {
      console.error(err);
      return;
    }
    const safeMessages = [
      "暂未读取到微信运动步数，请稍后重试。",
      "微信运动数据中没有今日步数，请稍后重试。",
      "今日暂未读取到步数，行走后再来修行。",
    ];
    wx.showModal({
      title: needsAuth ? "需要微信运动授权" : "同步失败",
      content: needsAuth
        ? "微信运动尚未授权。可在首页开启授权后，再同步今日步数。"
        : (safeMessages.includes(message) ? message : "暂时无法同步步数，请稍后重试。"),
      showCancel: false,
    });
    console.error(err);
  },

  saveShareSnapshot() {
    wx.setStorageSync("todayCultivation", {
      date: this.data.today,
      rawSteps: this.data.rawSteps,
      validSteps: this.data.validSteps,
      currentRealm: this.data.currentRealm,
      streakDays: this.data.streakDays,
      rawStepsDisplay: this.data.validStepsDisplay,
      qiGained: this.data.qiGained,
      qiGainedDisplay: this.data.qiGainedDisplay,
      nextRealmName: this.data.nextRealmName,
      remainingQi: this.data.remainingQi,
      remainingQiDisplay: this.data.remainingQiDisplay,
      syncResultHighlight: this.data.syncResultHighlight,
    });
  },

  goShare() {
    this.saveShareSnapshot();
    wx.navigateTo({
      url: "/pages/share/share",
    });
  },
});
