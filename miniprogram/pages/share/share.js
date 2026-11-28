const { trackEvent } = require("../../utils/analytics");
const { SHARE_COVER_IMAGE, buildAppMessageShare, buildTimelineShare } = require("../../utils/share");
const { formatChinaDate } = require("../../utils/shared/date");
const {
  buildShareCard,
  fetchShareProfile,
  generateShareImages,
  isImageAvailable,
} = require("../../utils/shareCard");

const EMPTY_CARD = buildShareCard({}, null, formatChinaDate());

function isAlbumPermissionError(error) {
  const message = String((error && (error.errMsg || error.message)) || error || "");
  return /auth deny|auth denied|authorize.*deny|authorize.*fail|用户拒绝|拒绝授权/i.test(message);
}

Page({
  data: {
    card: EMPTY_CARD,
    shareCard: EMPTY_CARD,
    todayCultivation: EMPTY_CARD,
    shareCoverImage: SHARE_COVER_IMAGE,
    posterImage: "",
    posterTempPath: "",
    posterError: false,
    generatingPoster: false,
    savingPoster: false,
    shareActionDisabled: true,
    saveActionDisabled: true,
  },

  onShow() {
    const requestGeneration = (this._requestGeneration || 0) + 1;
    this._requestGeneration = requestGeneration;
    const today = formatChinaDate();
    const saved = wx.getStorageSync("todayCultivation") || {};
    const currentDaySnapshot = saved.date === today && !saved.noTodayData ? saved : {};
    const cachedCard = buildShareCard(currentDaySnapshot, null, today);
    this._today = today;
    this._snapshot = currentDaySnapshot;
    this.applyCard(cachedCard, requestGeneration);
    this.enableShareMenu();

    fetchShareProfile(wx).then((profile) => {
      if (!this.isCurrentRequest(requestGeneration)) return;
      if (!profile) return;
      const card = buildShareCard(currentDaySnapshot, profile, today);
      if (!card.hasTodayData) {
        wx.setStorageSync("todayCultivation", { date: today, noTodayData: true });
      } else {
        const refreshedSnapshot = {
          ...currentDaySnapshot,
          date: today,
          alias: card.alias,
          profileVersion: card.profileVersion,
          growthVersion: card.growthVersion,
          serverDate: card.serverDate,
          currentRealm: card.currentRealm,
          rawSteps: card.rawSteps,
          validSteps: card.validSteps,
          rawStepsDisplay: card.rawStepsDisplay,
          qiGained: card.qiGained,
          qiGainedDisplay: card.qiGainedDisplay,
          syncResultHighlight: card.highlight,
          streakDays: card.streakDays,
          nextRealmName: card.nextRealmName,
          remainingQi: card.remainingQi,
        };
        wx.setStorageSync("todayCultivation", refreshedSnapshot);
        this._snapshot = refreshedSnapshot;
      }
      this.applyCard(card, requestGeneration);
    }).catch(() => {
      // A same-day cached card remains usable when the cloud request is unavailable.
    });
  },

  onHide() {
    this._requestGeneration = (this._requestGeneration || 0) + 1;
    this._renderGeneration = (this._renderGeneration || 0) + 1;
  },

  onUnload() {
    this._requestGeneration = (this._requestGeneration || 0) + 1;
    this._renderGeneration = (this._renderGeneration || 0) + 1;
  },

  enableShareMenu() {
    if (!wx.showShareMenu) return;
    wx.showShareMenu({
      withShareTicket: false,
      menus: ["shareAppMessage", "shareTimeline"],
    });
  },

  isCurrentRequest(generation) {
    return generation === this._requestGeneration && this._today === formatChinaDate();
  },

  applyCard(card, requestGeneration) {
    if (!this.isCurrentRequest(requestGeneration)) return;
    this._renderGeneration = (this._renderGeneration || 0) + 1;
    this._card = card;
    this.setData({
      card,
      shareCard: card,
      todayCultivation: card,
      shareCoverImage: SHARE_COVER_IMAGE,
      posterImage: "",
      posterTempPath: "",
      posterError: false,
      generatingPoster: false,
      savingPoster: false,
      shareActionDisabled: !card.hasTodayData,
      saveActionDisabled: !card.hasTodayData,
    });
    if (!card.hasTodayData) return;
    this.generateImages(requestGeneration);
    trackEvent("generate_share_card", {
      rawSteps: Number(card.rawSteps) || 0,
      validSteps: Number(card.validSteps) || 0,
      streakDays: Number(card.streakDays) || 0,
      highlightType: card.highlight.type,
    }, "pages/share/share");
  },

  async generateImages(requestGeneration = this._requestGeneration) {
    if (!this._card || !this._card.hasTodayData || !this.isCurrentRequest(requestGeneration)) return null;
    const card = this._card;
    const renderGeneration = (this._renderGeneration || 0) + 1;
    this._renderGeneration = renderGeneration;
    this.setData({
      posterError: false,
      posterTempPath: "",
      generatingPoster: true,
      shareActionDisabled: true,
      saveActionDisabled: true,
    });
    const renderTask = async () => {
      if (!this.isCurrentRequest(requestGeneration)
        || renderGeneration !== this._renderGeneration
        || card !== this._card) return null;
      let images;
      try {
        images = await generateShareImages(wx, this, card);
      } catch (error) {
        images = { coverPath: "", posterPath: "", posterError: error };
      }
      if (!this.isCurrentRequest(requestGeneration)
        || renderGeneration !== this._renderGeneration
        || card !== this._card) return null;
      const posterPath = images.posterPath || "";
      this.setData({
        shareCoverImage: images.coverPath || SHARE_COVER_IMAGE,
        posterImage: posterPath,
        posterTempPath: posterPath,
        posterError: !posterPath,
        generatingPoster: false,
        shareActionDisabled: !card.hasTodayData,
        saveActionDisabled: !card.hasTodayData || this.data.savingPoster,
      });
      return images;
    };
    const previousTask = this._renderQueue || Promise.resolve();
    const currentTask = previousTask.catch(() => {}).then(renderTask);
    this._renderQueue = currentTask.catch(() => {});
    return currentTask;
  },

  async onRetryGenerate() {
    await this.generateImages(this._requestGeneration);
  },

  onPosterPreviewError(event) {
    if (event && event.currentTarget && event.currentTarget.dataset.src !== this.data.posterImage) return;
    this.setData({ posterImage: "", posterTempPath: "", posterError: true });
  },

  async onSavePoster() {
    if (this.data.savingPoster) return;
    const requestGeneration = this._requestGeneration;
    const card = this._card;
    const date = this._today;
    let renderGeneration = this._renderGeneration;
    if (!this.isCurrentRequest(requestGeneration) || !card || !card.hasTodayData || card.date !== date) return;
    this.setData({ savingPoster: true, saveActionDisabled: true });
    try {
      let posterPath = this.data.posterTempPath;
      const isValidPath = posterPath && await isImageAvailable(wx, posterPath);
      if (!this.isCurrentRequest(requestGeneration) || this._card !== card || this._today !== date) return;
      if (!isValidPath) {
        const images = await this.generateImages(requestGeneration);
        posterPath = images && images.posterPath;
        renderGeneration = this._renderGeneration;
      }
      if (!posterPath || !this.isCurrentRequest(requestGeneration)
        || this._card !== card || this._today !== date
        || renderGeneration !== this._renderGeneration) return;
      if (!posterPath) {
        this.setData({ posterError: true });
        return;
      }
      await new Promise((resolve, reject) => {
        wx.saveImageToPhotosAlbum({ filePath: posterPath, success: resolve, fail: reject });
      });
    } catch (error) {
      if (!this.isCurrentRequest(requestGeneration) || this._card !== card || this._today !== date) return;
      if (isAlbumPermissionError(error)) {
        wx.showModal({
          title: "需要相册权限",
          content: "请在设置中允许保存图片到相册。",
          confirmText: "去设置",
          success: (result) => {
            if (result.confirm && wx.openSetting) wx.openSetting({});
          },
        });
      } else {
        this.setData({ posterError: true });
      }
    } finally {
      if (this._card === card && this._today === date) {
        this.setData({
          savingPoster: false,
          saveActionDisabled: !(card && card.hasTodayData),
        });
      }
    }
  },

  getShareImage() {
    const today = formatChinaDate();
    if (!this._card || !this._card.hasTodayData || this._today !== today || this._card.date !== today) {
      return SHARE_COVER_IMAGE;
    }
    return this.data.shareCoverImage || SHARE_COVER_IMAGE;
  },

  onShareAppMessage(options = {}) {
    const image = this.getShareImage();
    trackEvent("share_intent", {
      shareSource: "card",
      triggerSource: options.from || "button",
      rawSteps: Number(this.data.card.rawSteps) || 0,
      highlightType: this.data.card.highlight.type,
    }, "pages/share/share");
    return {
      ...buildAppMessageShare("card", image),
      imageUrl: image,
    };
  },

  onShareTimeline() {
    const image = this.getShareImage();
    trackEvent("share_intent", {
      shareSource: "card_timeline",
      triggerSource: "timeline",
      highlightType: this.data.card.highlight.type,
    }, "pages/share/share");
    return buildTimelineShare("card_timeline", image);
  },
});
