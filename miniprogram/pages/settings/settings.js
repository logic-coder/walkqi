const { readWeRunAuthorization, requestWeRunAuthorization } = require("../../utils/weRunAuthorization");
const { DAY_MS, formatChinaDate } = require("../../utils/shared/date");

const HOME_PROFILE_CACHE_KEY = "homeProfileSnapshot";
const REALM_PROFILE_CACHE_KEY = "realmProfileSnapshot";

function ensureLifecycleState(page) {
  if (!Number.isFinite(page._showGeneration)) page._showGeneration = 0;
  if (!Number.isFinite(page._aliasSaveEpoch)) page._aliasSaveEpoch = 0;
  if (!Number.isFinite(page._authorizationRequestId)) page._authorizationRequestId = 0;
  if (typeof page._pageVisible !== "boolean") page._pageVisible = false;
  if (typeof page._pageUnloaded !== "boolean") page._pageUnloaded = false;
  if (typeof page._aliasSaveInFlight !== "boolean") page._aliasSaveInFlight = false;
}

function isCurrentView(page, generation) {
  return page._pageVisible && !page._pageUnloaded && generation === page._showGeneration;
}

// 云端首次下发时没有 aliasSelection（道号由匿名生成器给出），
// 这里用当前道号文本反解出前缀/后缀，否则选择器会默认落到第一项，
// 出现「当前道号 远山道友 / 预览 青竹道友」这种对不上的情况。
function findAliasSelection(alias, prefixes, suffixes) {
  const text = String(alias || "");
  if (!text) return null;
  for (const prefix of prefixes) {
    if (!text.startsWith(prefix.text)) continue;
    const rest = text.slice(prefix.text.length);
    const suffix = suffixes.find((item) => item.text === rest);
    if (suffix) return { prefixId: prefix.id, suffixId: suffix.id };
  }
  return null;
}

function makeAliasView(profile) {
  const aliasCatalog = profile.aliasCatalog || { prefixes: [], suffixes: [] };
  const prefixes = Array.isArray(aliasCatalog.prefixes) ? aliasCatalog.prefixes : [];
  const suffixes = Array.isArray(aliasCatalog.suffixes) ? aliasCatalog.suffixes : [];
  const selection = profile.aliasSelection || findAliasSelection(profile.alias, prefixes, suffixes);
  const prefixIndex = Math.max(0, prefixes.findIndex((item) => item.id === selection?.prefixId));
  const suffixIndex = Math.max(0, suffixes.findIndex((item) => item.id === selection?.suffixId));
  const preview = `${prefixes[prefixIndex]?.text || ""}${suffixes[suffixIndex]?.text || ""}`;
  const alias = profile.alias || preview;

  return {
    alias,
    aliasDisplay: alias || "读取中",
    aliasSelection: selection,
    aliasChangeAvailableAt: Number(profile.aliasChangeAvailableAt) || 0,
    aliasCooldownActive: Number(profile.aliasChangeAvailableAt) > Date.now(),
    aliasChangeAvailableDate: Number(profile.aliasChangeAvailableAt) > 0
      ? formatChinaDate(Number(profile.aliasChangeAvailableAt))
      : "",
    aliasCatalog: { prefixes, suffixes },
    prefixIndex,
    suffixIndex,
    selectedPrefixId: prefixes[prefixIndex]?.id || "",
    selectedSuffixId: suffixes[suffixIndex]?.id || "",
    pickerPrefixText: prefixes[prefixIndex]?.text || "选择前缀",
    pickerSuffixText: suffixes[suffixIndex]?.text || "选择后缀",
    aliasPreview: preview || alias || "--",
    aliasHasChanges: !sameSelection(selection, prefixes[prefixIndex]?.id, suffixes[suffixIndex]?.id),
    profileVersion: Number(profile.profileVersion) || 0,
  };
}

function sameSelection(selection, prefixId, suffixId) {
  return Boolean(selection && selection.prefixId === prefixId && selection.suffixId === suffixId);
}

function canSaveAlias(state) {
  return Boolean(
    state.aliasLoaded && state.cloudReady && !state.aliasSaving && state.aliasHasChanges &&
    !state.aliasCooldownActive && state.selectedPrefixId && state.selectedSuffixId,
  );
}

function canRandomizeAlias(state) {
  return Boolean(
    state.aliasLoaded && !state.aliasSaving &&
    state.aliasCatalog.prefixes.length && state.aliasCatalog.suffixes.length,
  );
}

function pickerIndex(value, currentIndex) {
  const index = Number(value);
  return Number.isInteger(index) ? index : currentIndex;
}

Page({
  data: {
    cloudReady: false,
    aliasLoaded: false,
    aliasLoading: false,
    aliasSaving: false,
    aliasLoadError: "",
    alias: "",
    aliasDisplay: "读取中",
    aliasPreview: "",
    aliasSelection: null,
    aliasChangeAvailableAt: 0,
    aliasCooldownActive: false,
    aliasHasChanges: false,
    aliasCanSave: false,
    aliasSaveDisabled: true,
    aliasRandomDisabled: true,
    aliasSaveLabel: "保存道号",
    showAliasLoadError: false,
    aliasChangeAvailableDate: "",
    aliasCatalog: { prefixes: [], suffixes: [] },
    prefixIndex: 0,
    suffixIndex: 0,
    selectedPrefixId: "",
    selectedSuffixId: "",
    profileVersion: 0,
    weRunStatus: "loading",
    weRunStatusText: "正在读取授权状态",
    showAuthorizeButton: false,
    showOpenSettingsButton: false,
    showRetryAuthorizationButton: false,
    showRefreshAuthorizationButton: false,
    showSettingsLink: false,
    showAuthorizationError: false,
  },

  onLoad() {
    ensureLifecycleState(this);
    this._showGeneration = 0;
    this._aliasSaveEpoch = 0;
    this._authorizationRequestId = 0;
    this._pageVisible = false;
    this._pageUnloaded = false;
    this._aliasSaveInFlight = false;
  },

  onShow() {
    ensureLifecycleState(this);
    if (this._pageUnloaded) return Promise.resolve();
    this._pageVisible = true;
    const generation = ++this._showGeneration;
    const saveEpoch = this._aliasSaveEpoch;
    const app = getApp();
    const cloudReady = Boolean(wx.cloud && app && app.globalData && app.globalData.env);
    const aliasCooldownActive = this.data.aliasChangeAvailableAt > Date.now();
    const pageState = {
      ...this.data,
      cloudReady,
      aliasSaving: this._aliasSaveInFlight,
      aliasSaveLabel: this._aliasSaveInFlight ? "保存中" : "保存道号",
      aliasLoadError: "",
      showAliasLoadError: false,
      aliasCooldownActive,
    };
    const aliasCanSave = canSaveAlias(pageState);
    this.setData({
      ...pageState,
      aliasCanSave,
      aliasSaveDisabled: !aliasCanSave,
      aliasRandomDisabled: !canRandomizeAlias(pageState),
    });

    const tasks = [this.refreshWeRunAuthorization(generation)];
    if (cloudReady && !this._aliasSaveInFlight) {
      tasks.push(this.loadProfile(generation, saveEpoch));
    }
    return Promise.all(tasks);
  },

  onHide() {
    ensureLifecycleState(this);
    this._pageVisible = false;
    this._showGeneration += 1;
    this._authorizationRequestId += 1;
  },

  onUnload() {
    ensureLifecycleState(this);
    this._pageVisible = false;
    this._pageUnloaded = true;
    this._showGeneration += 1;
    this._authorizationRequestId += 1;
  },

  async loadProfile(generation, saveEpoch) {
    this.setData({ aliasLoading: true });
    try {
      const response = await wx.cloud.callFunction({ name: "getProfile", data: {} });
      const result = response.result || {};
      if (!result.success) throw new Error(result.errMsg || "读取道号失败");
      if (!isCurrentView(this, generation) || saveEpoch !== this._aliasSaveEpoch || this._aliasSaveInFlight) return;
      const aliasView = makeAliasView(result.data || {});
      // 目录只由云端 getProfile 提供。缺了就说明云端资料没同步，
      // 这时必须明确报错，不能把空数组当正常结果渲染成空选择器。
      if (!aliasView.aliasCatalog.prefixes.length || !aliasView.aliasCatalog.suffixes.length) {
        throw Object.assign(new Error("alias catalog missing"), { code: "ALIAS_CATALOG_MISSING" });
      }
      const pageState = { ...this.data, ...aliasView, aliasLoaded: true, aliasLoadError: "" };
      this.setData({
        ...aliasView,
        aliasLoaded: true,
        aliasLoadError: "",
        showAliasLoadError: false,
        aliasCanSave: canSaveAlias(pageState),
        aliasSaveDisabled: !canSaveAlias(pageState),
        aliasRandomDisabled: !canRandomizeAlias(pageState),
      });
    } catch (error) {
      if (isCurrentView(this, generation) && saveEpoch === this._aliasSaveEpoch && !this._aliasSaveInFlight) {
        const message = error && error.code === "ALIAS_CATALOG_MISSING"
          ? "道号功能暂不可用，请稍后重试。"
          : "暂时无法读取道号，请重试。";
        this.setData({ aliasLoadError: message, showAliasLoadError: true });
      }
    } finally {
      if (isCurrentView(this, generation)) this.setData({ aliasLoading: false });
    }
  },

  async readAndApplyAuthorization(requestId, generation) {
    try {
      const authorization = await readWeRunAuthorization(wx);
      if (requestId === this._authorizationRequestId && isCurrentView(this, generation)) {
        this.setWeRunStatus(authorization);
      }
      return authorization;
    } catch (error) {
      if (requestId === this._authorizationRequestId && isCurrentView(this, generation)) {
        this.setWeRunStatus(undefined, true);
      }
      return undefined;
    }
  },

  refreshWeRunAuthorization(generation) {
    ensureLifecycleState(this);
    const viewGeneration = generation === undefined ? this._showGeneration : generation;
    const requestId = ++this._authorizationRequestId;
    return this.readAndApplyAuthorization(requestId, viewGeneration);
  },

  setWeRunStatus(authorization, failed = false) {
    const status = failed ? "error" : authorization === true ? "authorized" : authorization === false ? "closed" : "unrequested";
    const labels = {
      authorized: "已授权",
      closed: "已关闭",
      unrequested: "未授权",
      error: "状态读取失败",
    };
    this.setData({
      weRunStatus: status,
      weRunStatusText: labels[status],
      showAuthorizeButton: status === "unrequested",
      showOpenSettingsButton: status === "closed",
      showRetryAuthorizationButton: status === "error",
      showRefreshAuthorizationButton: status === "authorized",
      showSettingsLink: status === "unrequested" || status === "error",
      showAuthorizationError: status === "error",
    });
  },

  async authorizeWeRun() {
    ensureLifecycleState(this);
    const requestId = ++this._authorizationRequestId;
    const generation = this._showGeneration;
    try {
      await requestWeRunAuthorization(wx);
      await this.readAndApplyAuthorization(requestId, generation);
    } catch (error) {
      await this.readAndApplyAuthorization(requestId, generation);
    }
  },

  retryAuthorizationStatus() {
    return this.refreshWeRunAuthorization();
  },

  onWeRunSettingsChanged(event) {
    ensureLifecycleState(this);
    if (!this._pageVisible || this._pageUnloaded) return Promise.resolve();
    const authSetting = event?.detail?.authSetting;
    if (authSetting && Object.prototype.hasOwnProperty.call(authSetting, "scope.werun")) {
      this._authorizationRequestId += 1;
      this.setWeRunStatus(authSetting["scope.werun"]);
      return Promise.resolve(authSetting["scope.werun"]);
    }
    return this.refreshWeRunAuthorization();
  },

  updateAliasPreview(prefixIndex, suffixIndex) {
    const prefixes = this.data.aliasCatalog.prefixes;
    const suffixes = this.data.aliasCatalog.suffixes;
    const prefix = prefixes[prefixIndex];
    const suffix = suffixes[suffixIndex];
    const nextState = {
      prefixIndex,
      suffixIndex,
      selectedPrefixId: prefix ? prefix.id : "",
      selectedSuffixId: suffix ? suffix.id : "",
      pickerPrefixText: prefix ? prefix.text : "选择前缀",
      pickerSuffixText: suffix ? suffix.text : "选择后缀",
      aliasHasChanges: !sameSelection(this.data.aliasSelection, prefix?.id, suffix?.id),
      aliasPreview: prefix && suffix ? `${prefix.text}${suffix.text}` : "--",
    };
    const pageState = { ...this.data, ...nextState };
    this.setData({
      ...nextState,
      aliasCanSave: canSaveAlias(pageState),
      aliasSaveDisabled: !canSaveAlias(pageState),
      aliasRandomDisabled: !canRandomizeAlias(pageState),
    });
  },

  onPrefixChange(event) {
    this.updateAliasPreview(pickerIndex(event.detail.value, this.data.prefixIndex), this.data.suffixIndex);
  },

  onSuffixChange(event) {
    this.updateAliasPreview(this.data.prefixIndex, pickerIndex(event.detail.value, this.data.suffixIndex));
  },

  randomAlias() {
    const { prefixes, suffixes } = this.data.aliasCatalog;
    if (!prefixes.length || !suffixes.length) return;
    this.updateAliasPreview(
      Math.floor(Math.random() * prefixes.length),
      Math.floor(Math.random() * suffixes.length),
    );
  },

  async saveAlias() {
    ensureLifecycleState(this);
    if (!this._pageVisible || this._pageUnloaded) return;
    const { selectedPrefixId, selectedSuffixId, aliasSelection, aliasSaving, aliasChangeAvailableAt } = this.data;
    if (aliasSaving || this._aliasSaveInFlight || !this.data.cloudReady || !selectedPrefixId || !selectedSuffixId) return;
    if (sameSelection(aliasSelection, selectedPrefixId, selectedSuffixId)) {
      wx.showToast({ title: "道号未变化", icon: "none" });
      return;
    }
    if (aliasChangeAvailableAt > Date.now()) {
      wx.showToast({ title: `道号可于 ${formatChinaDate(aliasChangeAvailableAt)} 修改`, icon: "none" });
      return;
    }

    const prefix = this.data.aliasCatalog.prefixes[this.data.prefixIndex];
    const suffix = this.data.aliasCatalog.suffixes[this.data.suffixIndex];
    const preview = `${prefix.text}${suffix.text}`;
    const saveEpoch = ++this._aliasSaveEpoch;
    this._aliasSaveInFlight = true;
    this.setData({ aliasSaving: true, aliasCanSave: false, aliasSaveDisabled: true, aliasRandomDisabled: true, aliasSaveLabel: "保存中" });
    try {
      const response = await wx.cloud.callFunction({
        name: "updateProfilePreference",
        data: { type: "alias", prefixId: selectedPrefixId, suffixId: selectedSuffixId },
      });
      const result = response.result || {};
      if (!result.success) throw new Error(result.errMsg || "保存道号失败");
      const identity = result.data || {};
      const nextAlias = identity.alias || preview;
      const nextSelection = identity.aliasSelection || { prefixId: selectedPrefixId, suffixId: selectedSuffixId };
      const nextVersion = Number(identity.profileVersion ?? this.data.profileVersion) || 0;
      const nextAvailableAt = Number(identity.aliasChangeAvailableAt) || Date.now() + 7 * DAY_MS;
      if (this._pageVisible && !this._pageUnloaded) this.setData({
        alias: nextAlias,
        aliasDisplay: nextAlias,
        aliasPreview: nextAlias,
        aliasSelection: nextSelection,
        aliasChangeAvailableAt: nextAvailableAt,
        aliasCooldownActive: nextAvailableAt > Date.now(),
        aliasHasChanges: false,
        aliasCanSave: false,
        aliasSaveDisabled: true,
        aliasChangeAvailableDate: formatChinaDate(nextAvailableAt),
        profileVersion: nextVersion,
      });
      wx.removeStorageSync(HOME_PROFILE_CACHE_KEY);
      wx.removeStorageSync(REALM_PROFILE_CACHE_KEY);
      const todayCultivation = wx.getStorageSync("todayCultivation");
      if (todayCultivation && typeof todayCultivation === "object") {
        wx.setStorageSync("todayCultivation", {
          ...todayCultivation,
          alias: nextAlias,
          profileVersion: nextVersion,
        });
      }
      if (this._pageVisible && !this._pageUnloaded) wx.showToast({ title: "道号已保存", icon: "success" });
    } catch (error) {
      if (this._pageVisible && !this._pageUnloaded) wx.showToast({ title: error.message || "保存道号失败", icon: "none" });
    } finally {
      this._aliasSaveInFlight = false;
      if (saveEpoch === this._aliasSaveEpoch && this._pageVisible && !this._pageUnloaded) {
        const pageState = { ...this.data, aliasSaving: false };
        this.setData({
          aliasSaving: false,
          aliasSaveLabel: "保存道号",
          aliasCanSave: canSaveAlias(pageState),
          aliasSaveDisabled: !canSaveAlias(pageState),
          aliasRandomDisabled: !canRandomizeAlias(pageState),
        });
      }
    }
  },

  clearLocalData() {
    wx.showModal({
      title: "清除本地数据",
      content: "这会清除本机缓存的页面快照和今日步数卡信息，不会删除云数据库中的修行记录。",
      success: (res) => {
        if (!res.confirm) return;
        [
          "todayCultivation",
          HOME_PROFILE_CACHE_KEY,
          "homeAutoSyncAttemptDate",
          "homeAutoSyncState",
          "recentLogsSnapshot",
          REALM_PROFILE_CACHE_KEY,
        ].forEach((key) => wx.removeStorageSync(key));
        wx.showToast({ title: "已清除", icon: "success" });
      },
    });
  },
});
