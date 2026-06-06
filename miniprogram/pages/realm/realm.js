const { REALMS, NORMAL_TECHNIQUES, RARE_TECHNIQUES, TITLES, formatFriendlyNumber, getRealmGroup, getRealmProgress, getRareTechniqueFragmentTarget } = require("../../utils/cultivation");

const AVG_DAILY_QI = 7000;
const REALM_PROFILE_CACHE_KEY = "realmProfileSnapshot";

function uniqueGroups(realms) {
  return Array.from(new Set(realms.map((item) => item.group)));
}

function buildPanelTabs(activePanel) {
  return [
    { id: "realm", text: "境界", className: activePanel === "realm" ? "panel-tab active" : "panel-tab" },
    { id: "technique", text: "功法", className: activePanel === "technique" ? "panel-tab active" : "panel-tab" },
    { id: "titles", text: "称号", className: activePanel === "titles" ? "panel-tab active" : "panel-tab" },
  ];
}

function buildPanelVisibility(activePanel) {
  return {
    showRealmPanel: activePanel === "realm",
    showTechniquePanel: activePanel === "technique",
    showTitlesPanel: activePanel === "titles",
  };
}

function buildRealmGroups(activeGroup, currentGroup) {
  return uniqueGroups(REALMS).map((group, index) => ({
    name: group,
    viewId: `realm_group_${index}`,
    className: group === activeGroup ? "realm-group active" : (group === currentGroup ? "realm-group current" : "realm-group"),
  }));
}

function findRealmGroupViewId(groupName) {
  const index = uniqueGroups(REALMS).findIndex((group) => group === groupName);
  return `realm_group_${Math.max(index, 0)}`;
}

function estimateDays(minQi) {
  const qi = Math.max(Number(minQi) || 0, 0);
  if (qi <= 0) return "起点";
  return `约 ${Math.ceil(qi / AVG_DAILY_QI)} 天`;
}

function buildRealmItems(activeGroup, currentRealm) {
  return REALMS
    .filter((item) => item.group === activeGroup)
    .map((item) => ({
      ...item,
      estimateText: estimateDays(item.minQi),
      displayMinQi: formatFriendlyNumber(item.minQi),
      className: item.name === currentRealm ? "realm-item active" : "realm-item",
      current: item.name === currentRealm,
    }));
}

function buildTitleViews(unlockedTitleIds, activeTitleId) {
  return TITLES.map((item) => {
    const unlocked = unlockedTitleIds.includes(item.id);
    const active = activeTitleId === item.id;
    return {
      ...item,
      unlocked,
      active,
      className: active ? "title-chip active" : (unlocked ? "title-chip unlocked" : "title-chip locked"),
      disabled: !unlocked || active,
    };
  });
}

Page({
  data: {
    cloudReady: false,
    loading: false,
    totalQi: 0,
    totalQiDisplay: "0",
    currentRealm: "炼气一层",
    progressPercent: 0,
    nextRealmName: "炼气二层",
    remainingQi: 3000,
    remainingQiDisplay: "3000",
    hasRemainingQi: true,
    panelTabs: buildPanelTabs("realm"),
    activePanel: "realm",
    ...buildPanelVisibility("realm"),
    realmGroups: buildRealmGroups("炼气", "炼气"),
    realmGroupScrollIntoView: "realm_group_0",
    activeRealmGroup: "炼气",
    currentRealmGroup: "炼气",
    activeRealmItems: buildRealmItems("炼气", "炼气一层"),
    titleTotalCount: TITLES.length,
    rareTechniqueViews: [],
    titleViews: [],
    currentTechnique: { id: "buxu_yinqi", name: "步虚引气诀", day: 0, completed: false },
    currentTechniqueText: "尚未开始",
    smallCycleProgressText: "小周天 0/7 门",
    nextNormalTechniqueName: "步虚引气诀",
    techniqueCycleCount: 0,
    completedNormalTechniqueCount: 0,
    completedNormalTechniqueIds: [],
    rareTechniqueFragments: 0,
    rareTechniqueFragmentTarget: 5,
    ownedRareTechniqueIds: [],
    activeRareTechniqueId: "",
    unlockedTitleIds: [],
    unlockedTitleCount: 0,
    activeTitleId: "",
    activeTitleName: "未获称号",
  },

  onLoad() {
    const currentRealmGroup = getRealmGroup(this.data.currentRealm) || REALMS[0].group;
    this.setData({
      currentRealmGroup,
      activeRealmGroup: currentRealmGroup,
      realmGroups: buildRealmGroups(currentRealmGroup, currentRealmGroup),
      realmGroupScrollIntoView: findRealmGroupViewId(currentRealmGroup),
      activeRealmItems: buildRealmItems(currentRealmGroup, this.data.currentRealm),
      rareTechniqueViews: RARE_TECHNIQUES.map((item) => ({
        ...item,
        owned: false,
        active: false,
        bonusPercent: Math.round(item.bonusRate * 100),
        className: "rare-item surface",
        buttonClassName: "mini-button",
        buttonDisabled: true,
        actionText: "未参悟",
      })),
      titleViews: TITLES.map((item) => ({
        ...item,
        unlocked: false,
        active: false,
        className: "title-chip locked",
        disabled: true,
      })),
    });
    this.restoreCachedProfile();
  },

  onShow() {
    this.checkCloudReady();
    if (this.data.cloudReady) {
      this.loadProfile();
    }
  },

  checkCloudReady() {
    const app = getApp();
    const cloudReady = Boolean(wx.cloud && app.globalData.env);
    this.setData({ cloudReady });
    return cloudReady;
  },

  async loadProfile() {
    this.setData({ loading: true });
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
        title: "读取境界失败",
        icon: "none",
      });
      console.error(err);
    } finally {
      this.setData({ loading: false });
    }
  },

  buildProfileView(profile) {
    const totalQi = Number(profile.totalQi) || 0;
    const progress = getRealmProgress(totalQi);
    const activeTitle = profile.activeTitle || null;
    const ownedRareTechniqueIds = profile.ownedRareTechniqueIds || [];
    const unlockedTitleIds = profile.unlockedTitleIds || [];
    const activeRareTechniqueId = profile.activeRareTechniqueId || "";
    const activeTitleId = profile.activeTitleId || "";
    const currentTechnique = profile.currentTechnique || this.data.currentTechnique;
    const currentRealm = profile.currentRealm || progress.current.name;
    const currentRealmGroup = getRealmGroup(currentRealm) || REALMS[0].group;
    const activeRealmGroup = this.data.activeRealmGroup || currentRealmGroup;
    const activePanel = this.data.activePanel || "realm";

    return {
      totalQi,
      totalQiDisplay: formatFriendlyNumber(totalQi),
      currentRealm,
      progressPercent: progress.percent,
      nextRealmName: progress.next ? progress.next.name : "已达当前最高境界",
      remainingQi: progress.remainingQi,
      remainingQiDisplay: formatFriendlyNumber(progress.remainingQi),
      hasRemainingQi: progress.remainingQi > 0,
      ...buildPanelVisibility(activePanel),
      currentRealmGroup,
      activeRealmGroup,
      realmGroups: buildRealmGroups(activeRealmGroup, currentRealmGroup),
      realmGroupScrollIntoView: findRealmGroupViewId(activeRealmGroup),
      activeRealmItems: buildRealmItems(activeRealmGroup, currentRealm),
      currentTechnique,
      currentTechniqueText: currentTechnique.completed ? "已修成" : `第 ${Number(currentTechnique.day) || 0}/7 日`,
      smallCycleProgressText: profile.smallCycleProgressText || `小周天 ${Number(profile.smallCycleProgress) || 0}/7 门`,
      nextNormalTechniqueName: profile.nextNormalTechnique ? profile.nextNormalTechnique.name : "步虚引气诀",
      techniqueCycleCount: Number(profile.techniqueCycleCount) || 0,
      completedNormalTechniqueIds: profile.completedNormalTechniqueIds || [],
      completedNormalTechniqueCount: (profile.completedNormalTechniqueIds || []).length,
      rareTechniqueFragments: Number(profile.rareTechniqueFragments) || 0,
      rareTechniqueFragmentTarget: Number(profile.rareTechniqueFragmentTarget) || getRareTechniqueFragmentTarget(ownedRareTechniqueIds),
      ownedRareTechniqueIds,
      activeRareTechniqueId,
      unlockedTitleIds,
      unlockedTitleCount: unlockedTitleIds.length,
      activeTitleId,
      activeTitleName: activeTitle ? activeTitle.name : "未获称号",
      rareTechniqueViews: RARE_TECHNIQUES.map((item) => ({
        ...item,
        owned: ownedRareTechniqueIds.includes(item.id),
        active: activeRareTechniqueId === item.id,
        bonusPercent: Math.round(item.bonusRate * 100),
        className: activeRareTechniqueId === item.id ? "rare-item surface active" : "rare-item surface",
        buttonClassName: activeRareTechniqueId === item.id ? "mini-button selected" : "mini-button",
        buttonDisabled: !ownedRareTechniqueIds.includes(item.id),
        actionText: activeRareTechniqueId === item.id ? "已激活" : (ownedRareTechniqueIds.includes(item.id) ? "激活" : "未参悟"),
      })),
      titleViews: buildTitleViews(unlockedTitleIds, activeTitleId),
    };
  },

  applyProfile(profile) {
    const viewData = this.buildProfileView(profile);
    this.setData(viewData);
    this.cacheProfile(viewData);
  },

  restoreCachedProfile() {
    const snapshot = wx.getStorageSync(REALM_PROFILE_CACHE_KEY);
    if (!snapshot || !snapshot.data) return;
    this.setData({
      ...snapshot.data,
      ...buildPanelVisibility(snapshot.data.activePanel || this.data.activePanel || "realm"),
    });
  },

  cacheProfile(viewData) {
    wx.setStorageSync(REALM_PROFILE_CACHE_KEY, {
      updatedAt: Date.now(),
      data: viewData,
    });
  },

  hasId(list, id) {
    return Array.isArray(list) && list.includes(id);
  },

  switchPanel(event) {
    const panel = event.currentTarget.dataset.panel;
    if (!panel || panel === this.data.activePanel) return;
    this.setData({
      activePanel: panel,
      panelTabs: buildPanelTabs(panel),
      ...buildPanelVisibility(panel),
    });
  },

  switchRealmGroup(event) {
    const group = event.currentTarget.dataset.group;
    if (!group || group === this.data.activeRealmGroup) return;
    this.setData({
      activeRealmGroup: group,
      realmGroups: buildRealmGroups(group, this.data.currentRealmGroup),
      realmGroupScrollIntoView: event.currentTarget.dataset.viewId || findRealmGroupViewId(group),
      activeRealmItems: buildRealmItems(group, this.data.currentRealm),
    });
  },

  async switchTitle(event) {
    const id = event.currentTarget.dataset.id;
    if (!this.hasId(this.data.unlockedTitleIds, id) || id === this.data.activeTitleId) return;
    await this.updatePreference("title", id, "称号已切换");
  },

  async switchRareTechnique(event) {
    const id = event.currentTarget.dataset.id;
    if (!this.hasId(this.data.ownedRareTechniqueIds, id) || id === this.data.activeRareTechniqueId) return;
    await this.updatePreference("rareTechnique", id, "功法已切换");
  },

  async updatePreference(type, id, toastTitle) {
    if (!this.data.cloudReady || this.data.loading) return;
    this.setData({ loading: true });
    try {
      const resp = await wx.cloud.callFunction({
        name: "updateProfilePreference",
        data: { type, id },
      });
      const result = resp.result || {};
      if (!result.success) {
        throw new Error(result.errMsg || "更新失败");
      }
      wx.showToast({ title: toastTitle, icon: "success" });
      await this.loadProfile();
    } catch (err) {
      wx.showToast({
        title: err.message || "更新失败",
        icon: "none",
      });
    } finally {
      this.setData({ loading: false });
    }
  },
});
