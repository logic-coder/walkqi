const { REALMS, NORMAL_TECHNIQUES, RARE_TECHNIQUES, TITLES, formatFriendlyNumber, getRealmGroup, getRealmProgress, getRareTechniqueFragmentTarget } = require("../../utils/cultivation");
const { TITLE_DESCRIPTIONS, NORMAL_TECHNIQUE_INSIGHTS, RARE_TECHNIQUE_INSIGHTS, NORMAL_TECHNIQUE_LOCKED_HINT, RARE_FRAGMENT_TEMPLATE } = require("../../utils/displayText");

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
    { id: "leaderboard", text: "天机榜", className: activePanel === "leaderboard" ? "panel-tab active" : "panel-tab" },
  ];
}

function buildPanelVisibility(activePanel) {
  return {
    showRealmPanel: activePanel === "realm",
    showTechniquePanel: activePanel === "technique",
    showTitlesPanel: activePanel === "titles",
    showLeaderboardPanel: activePanel === "leaderboard",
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

function buildTitleWallHeader(activeTitle, unlockedTitleIds) {
  const unlockedCount = Array.isArray(unlockedTitleIds) ? unlockedTitleIds.length : 0;
  const totalCount = TITLES.length;
  const description = activeTitle
    ? (TITLE_DESCRIPTIONS[activeTitle.id] || "步履有恒，灵息渐稳")
    : "尚无佩戴称号";
  return {
    activeTitleName: activeTitle ? activeTitle.name : "未获称号",
    unlockedCount,
    totalCount,
    description,
  };
}

function buildTitleWallBadges(unlockedTitleIds, activeTitleId) {
  return TITLES.map((item) => {
    const unlocked = unlockedTitleIds.includes(item.id);
    const active = activeTitleId === item.id;
    return {
      id: item.id,
      name: item.name,
      unlocked,
      active,
      className: active
        ? "title-badge active"
        : (unlocked ? "title-badge unlocked" : "title-badge locked"),
      disabled: !unlocked || active,
    };
  });
}

function buildNormalTechniqueScrolls(completedNormalTechniqueIds, currentTechnique) {
  const completedSet = new Set(Array.isArray(completedNormalTechniqueIds) ? completedNormalTechniqueIds : []);
  const currentId = currentTechnique && currentTechnique.id;
  const currentDay = currentTechnique ? Number(currentTechnique.day) || 0 : 0;
  const isCurrentCompleted = currentTechnique ? Boolean(currentTechnique.completed) : false;

  return NORMAL_TECHNIQUES.map((item) => {
    const completed = completedSet.has(item.id);
    const isCurrent = item.id === currentId;
    let status = "locked";
    if (isCurrent) status = isCurrentCompleted ? "completed" : "current";
    else if (completed) status = "completed";

    const insight = completed ? (NORMAL_TECHNIQUE_INSIGHTS[item.id] || "") : "";

    let progressText = "";
    if (isCurrent && !isCurrentCompleted) {
      progressText = `第 ${currentDay}/7 日`;
    } else if (completed) {
      progressText = "已参悟";
    } else {
      progressText = NORMAL_TECHNIQUE_LOCKED_HINT;
    }

    return {
      id: item.id,
      name: item.name,
      status,
      insight,
      progressText,
      showInsight: completed,
      className: status === "current"
        ? "scroll-card current"
        : (status === "completed" ? "scroll-card completed" : "scroll-card locked"),
    };
  });
}

function buildRareSecretScrolls(ownedRareTechniqueIds, activeRareTechniqueId, rareTechniqueFragments, rareTechniqueFragmentTarget) {
  const ownedSet = new Set(Array.isArray(ownedRareTechniqueIds) ? ownedRareTechniqueIds : []);
  const nextRareTechnique = RARE_TECHNIQUES.find((item) => !ownedSet.has(item.id));
  const nextRareTechniqueId = nextRareTechnique ? nextRareTechnique.id : "";

  return RARE_TECHNIQUES.map((item) => {
    const owned = ownedSet.has(item.id);
    const active = activeRareTechniqueId === item.id;
    const showFragmentProgress = !owned && item.id === nextRareTechniqueId;
    const fragmentText = showFragmentProgress
      ? RARE_FRAGMENT_TEMPLATE.replace("{current}", String(rareTechniqueFragments)).replace("{target}", String(rareTechniqueFragmentTarget))
      : "";

    const insight = owned ? (RARE_TECHNIQUE_INSIGHTS[item.id] || "") : "";

    let statusLabel = "";
    if (active) statusLabel = "当前参悟";
    else if (owned) statusLabel = "已得秘卷";
    else statusLabel = showFragmentProgress ? "待集残卷" : "尚未显现";

    return {
      id: item.id,
      name: item.name,
      direction: item.direction || "",
      bonusPercent: Math.round((item.bonusRate || 0) * 100),
      insight,
      showInsight: owned,
      statusLabel,
      fragmentText,
      showFragmentProgress,
      className: active
        ? "secret-scroll active"
        : (owned ? "secret-scroll owned" : "secret-scroll locked"),
      buttonClassName: active ? "mini-button selected" : "mini-button",
      buttonDisabled: !owned,
      actionText: active ? "已激活" : (owned ? "激活" : "未参悟"),
    };
  });
}

function formatLeaderboardRank(rank) {
  const value = Math.trunc(Number(rank) || 0);
  if (value <= 0) return "";
  const digits = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  const units = ["", "十", "百", "千"];
  if (value >= 10000) return `第${value}`;

  const chars = String(value).split("").map(Number);
  let text = "";
  let pendingZero = false;
  chars.forEach((digit, index) => {
    const unitIndex = chars.length - index - 1;
    if (digit === 0) {
      pendingZero = text.length > 0 && unitIndex > 0;
      return;
    }
    if (pendingZero) {
      text += "零";
      pendingZero = false;
    }
    text += `${digits[digit]}${units[unitIndex]}`;
  });
  if (text.startsWith("一十")) text = text.slice(1);
  return `第${text}`;
}

function buildLeaderboardRows(rows = []) {
  return rows.map((item) => ({
    rank: Number(item.rank) || 0,
    rankDisplay: formatLeaderboardRank(item.rank),
    alias: item.alias || "匿名同修",
    currentRealm: item.currentRealm || "未入境",
    weeklyQi: Number(item.weeklyQi) || 0,
    weeklyQiDisplay: formatFriendlyNumber(item.weeklyQi),
    weeklyValidSteps: Number(item.weeklyValidSteps) || 0,
    weeklyValidStepsDisplay: formatFriendlyNumber(item.weeklyValidSteps),
    className: item.isMine ? "leaderboard-row mine" : "leaderboard-row",
    showMineMark: Boolean(item.isMine),
  }));
}

function buildLeaderboardMe(me = {}) {
  const rank = Number(me.rank) || 0;
  return {
    rank,
    alias: me.alias || "",
    currentRealm: me.currentRealm || "",
    weeklyQi: Number(me.weeklyQi) || 0,
    weeklyQiDisplay: formatFriendlyNumber(me.weeklyQi),
    weeklyValidSteps: Number(me.weeklyValidSteps) || 0,
    weeklyValidStepsDisplay: formatFriendlyNumber(me.weeklyValidSteps),
    aliasText: me.alias ? `道号：${me.alias}` : "道号：炼化后显化",
    rankText: rank > 0 ? formatLeaderboardRank(rank) : "还需勤加修炼",
  };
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

    // 称号墙
    titleWallHeader: buildTitleWallHeader(null, []),
    titleWallBadges: [],

    // 普通功法
    normalTechniqueScrolls: [],
    currentTechnique: { id: "buxu_yinqi", name: "步虚引气诀", day: 0, completed: false },
    currentTechniqueText: "尚未开始",
    smallCycleProgressText: "小周天 0/7 门",
    nextNormalTechniqueName: "步虚引气诀",
    techniqueCycleCount: 0,
    completedNormalTechniqueCount: 0,

    // 稀有功法
    rareSecretScrolls: [],
    rareTechniqueFragments: 0,
    rareTechniqueFragmentTarget: 5,
    ownedRareTechniqueIds: [],
    activeRareTechniqueId: "",

    unlockedTitleIds: [],
    activeTitleId: "",

    leaderboardLoading: false,
    leaderboardLoaded: false,
    leaderboardRows: [],
    leaderboardMe: buildLeaderboardMe(),
    leaderboardWeekRange: "",
    leaderboardError: "",
    hasLeaderboardRows: false,
    showLeaderboardEmpty: true,
  },

  onLoad() {
    const currentRealmGroup = getRealmGroup(this.data.currentRealm) || REALMS[0].group;
    const titleWallHeader = buildTitleWallHeader(null, []);
    const titleWallBadges = buildTitleWallBadges([], "");
    const normalTechniqueScrolls = buildNormalTechniqueScrolls([], this.data.currentTechnique);
    const rareSecretScrolls = buildRareSecretScrolls([], "", 0, 5);

    this.setData({
      currentRealmGroup,
      activeRealmGroup: currentRealmGroup,
      realmGroups: buildRealmGroups(currentRealmGroup, currentRealmGroup),
      realmGroupScrollIntoView: findRealmGroupViewId(currentRealmGroup),
      activeRealmItems: buildRealmItems(currentRealmGroup, this.data.currentRealm),
      titleWallHeader,
      titleWallBadges,
      normalTechniqueScrolls,
      rareSecretScrolls,
    });
    this.restoreCachedProfile();
  },

  onShow() {
    this.checkCloudReady();
    if (this.data.cloudReady) {
      this.loadProfile();
      if (this.data.activePanel === "leaderboard") {
        this.loadWeeklyLeaderboard();
      }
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

    const titleWallHeader = buildTitleWallHeader(activeTitle, unlockedTitleIds);
    const titleWallBadges = buildTitleWallBadges(unlockedTitleIds, activeTitleId);

    const normalTechniqueScrolls = buildNormalTechniqueScrolls(
      profile.completedNormalTechniqueIds || [],
      currentTechnique
    );

    const rareFragments = Number(profile.rareTechniqueFragments) || 0;
    const rareFragmentTarget = Number(profile.rareTechniqueFragmentTarget) || getRareTechniqueFragmentTarget(ownedRareTechniqueIds);
    const rareSecretScrolls = buildRareSecretScrolls(
      ownedRareTechniqueIds,
      activeRareTechniqueId,
      rareFragments,
      rareFragmentTarget
    );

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

      titleWallHeader,
      titleWallBadges,
      normalTechniqueScrolls,
      currentTechnique,
      currentTechniqueText: currentTechnique.completed ? "已修成" : `第 ${Number(currentTechnique.day) || 0}/7 日`,
      smallCycleProgressText: profile.smallCycleProgressText || `小周天 ${Number(profile.smallCycleProgress) || 0}/7 门`,
      nextNormalTechniqueName: profile.nextNormalTechnique ? profile.nextNormalTechnique.name : "步虚引气诀",
      techniqueCycleCount: Number(profile.techniqueCycleCount) || 0,
      completedNormalTechniqueCount: (profile.completedNormalTechniqueIds || []).length,
      rareSecretScrolls,
      rareTechniqueFragments: rareFragments,
      rareTechniqueFragmentTarget: rareFragmentTarget,
      ownedRareTechniqueIds,
      activeRareTechniqueId,
      unlockedTitleIds,
      activeTitleId,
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
    if (panel === "leaderboard") {
      this.loadWeeklyLeaderboard();
    }
  },

  async loadWeeklyLeaderboard() {
    if (!this.checkCloudReady() || this.data.leaderboardLoading) return;
    this.setData({ leaderboardLoading: true, leaderboardError: "", showLeaderboardEmpty: false });
    try {
      const resp = await wx.cloud.callFunction({
        name: "getWeeklyLeaderboard",
        data: { limit: 10 },
      });
      const result = resp.result || {};
      if (!result.success) {
        throw new Error(result.errMsg || "读取失败");
      }
      const data = result.data || {};
      const rows = buildLeaderboardRows(data.top || []);
      this.setData({
        leaderboardLoaded: true,
        leaderboardRows: rows,
        leaderboardMe: buildLeaderboardMe(data.me || {}),
        leaderboardWeekRange: data.weekRange || "",
        hasLeaderboardRows: rows.length > 0,
        showLeaderboardEmpty: rows.length === 0,
      });
    } catch (err) {
      this.setData({
        leaderboardLoaded: true,
        leaderboardError: err.message || "读取天机榜失败",
        showLeaderboardEmpty: true,
      });
      wx.showToast({
        title: err.message || "读取天机榜失败",
        icon: "none",
      });
    } finally {
      this.setData({ leaderboardLoading: false });
    }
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
