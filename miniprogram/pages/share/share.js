const { trackEvent } = require("../../utils/analytics");
const { formatFriendlyNumber } = require("../../utils/cultivation");
const { SHARE_COVER_IMAGE, buildAppMessageShare, buildTimelineShare, buildShareTitle, buildTimelineTitle } = require("../../utils/share");

const DEFAULT_HIGHLIGHT = {
  type: "none",
  title: "",
  subtitle: "今日步数，炼成修为",
  metrics: {},
  shareable: false,
};

const DEFAULT_CARD = {
  date: "",
  rawSteps: 0,
  rawStepsDisplay: "0",
  validSteps: 0,
  qiGained: 0,
  qiGainedDisplay: "0",
  currentRealm: "未记录",
  nextRealmName: "未记录",
  remainingQi: 0,
  remainingQiDisplay: "0",
  nextRealmProgressText: "未记录",
  streakDays: 0,
  highlight: DEFAULT_HIGHLIGHT,
  hasHighlight: false,
};

function hasMeaningfulHighlight(highlight) {
  if (!highlight || !highlight.type) return false;
  return !["none", "steps"].includes(highlight.type);
}

function buildNextRealmProgressText(card) {
  const remainingQi = Number(card.remainingQi) || 0;
  if (remainingQi > 0) {
    return `还需 ${card.remainingQiDisplay || formatFriendlyNumber(remainingQi)} 灵气`;
  }
  if (String(card.nextRealmName || "").includes("最高境界")) {
    return "已达最高境界";
  }
  return "未记录";
}

function buildShareCoverCopy(card) {
  return {
    heroLabel: "今日步数",
    heroValue: card.rawStepsDisplay,
    heroUnit: "步",
    rows: [
      { label: "当前境界", value: card.currentRealm },
      { label: "连续记录", value: `${Number(card.streakDays) || 0} 天` },
      { label: "今日获得", value: `${card.qiGainedDisplay} 灵气` },
      { label: "下一境界", value: card.nextRealmProgressText },
    ],
  };
}

function drawShareCoverRow(ctx, row, y) {
  ctx.setFillStyle("rgba(255, 254, 249, 0.82)");
  ctx.fillRect(32, y, 436, 48);
  ctx.setFillStyle("#5f7472");
  ctx.setFontSize(22);
  ctx.fillText(row.label, 48, y + 31);
  ctx.setFillStyle("#12886d");
  ctx.setFontSize(24);
  ctx.setTextAlign("right");
  ctx.fillText(String(row.value || ""), 452, y + 31);
  ctx.setTextAlign("left");
}

function normalizeHighlight(highlight, card) {
  const value = highlight || {};
  return {
    ...DEFAULT_HIGHLIGHT,
    ...value,
    title: value.title || DEFAULT_HIGHLIGHT.title,
    subtitle: value.subtitle || DEFAULT_HIGHLIGHT.subtitle,
    metrics: {
      ...(value.metrics || {}),
      rawStepsDisplay: card.rawStepsDisplay,
      deltaQiDisplay: card.qiGainedDisplay,
      streakDaysDisplay: String(Number(card.streakDays) || 0),
      currentRealm: card.currentRealm,
    },
  };
}

Page({
  data: {
    card: DEFAULT_CARD,
    shareCoverImage: SHARE_COVER_IMAGE,
  },

  onShow() {
    const saved = wx.getStorageSync("todayCultivation") || {};
    const card = {
      ...DEFAULT_CARD,
      ...saved,
    };
    card.rawStepsDisplay = saved.rawStepsDisplay || formatFriendlyNumber(card.validSteps || card.rawSteps);
    card.qiGainedDisplay = card.qiGainedDisplay || formatFriendlyNumber(card.qiGained);
    card.remainingQiDisplay = card.remainingQiDisplay || formatFriendlyNumber(card.remainingQi);
    card.nextRealmProgressText = buildNextRealmProgressText(card);
    card.highlight = normalizeHighlight(saved.syncResultHighlight, card);
    card.hasHighlight = hasMeaningfulHighlight(card.highlight);
    this.setData({ card, shareCoverImage: SHARE_COVER_IMAGE });
    this.generateShareCover(card);
    trackEvent("generate_share_card", {
      rawSteps: Number(card.rawSteps) || 0,
      validSteps: Number(card.validSteps) || 0,
      streakDays: Number(card.streakDays) || 0,
      highlightType: card.highlight.type,
    }, "pages/share/share");
    if (wx.showShareMenu) {
      wx.showShareMenu({
        withShareTicket: false,
        menus: ["shareAppMessage"],
      });
    }
  },

  generateShareCover(card) {
    if (!wx.createCanvasContext || !wx.canvasToTempFilePath) {
      this.setData({ shareCoverImage: SHARE_COVER_IMAGE });
      return;
    }

    const ctx = wx.createCanvasContext("shareCoverCanvas", this);
    ctx.setFillStyle("#eef7f2");
    ctx.fillRect(0, 0, 500, 400);
    const coverCopy = buildShareCoverCopy(card);
    ctx.setFillStyle("#5f7472");
    ctx.setFontSize(24);
    ctx.fillText(coverCopy.heroLabel, 32, 54);
    ctx.setFillStyle("#17352f");
    ctx.setFontSize(64);
    ctx.fillText(coverCopy.heroValue, 32, 118);
    ctx.setFillStyle("#12886d");
    ctx.setFontSize(24);
    ctx.fillText(coverCopy.heroUnit, 188, 112);
    coverCopy.rows.forEach((row, index) => {
      drawShareCoverRow(ctx, row, 148 + (index * 62));
    });

    ctx.draw(false, () => {
      wx.canvasToTempFilePath({
        canvasId: "shareCoverCanvas",
        width: 500,
        height: 400,
        destWidth: 1000,
        destHeight: 800,
        success: (res) => {
          this.setData({ shareCoverImage: res.tempFilePath || SHARE_COVER_IMAGE });
        },
        fail: () => {
          this.setData({ shareCoverImage: SHARE_COVER_IMAGE });
        },
      }, this);
    });
  },

  onShareAppMessage(options = {}) {
    trackEvent("share_intent", {
      shareSource: "card",
      triggerSource: options.from || "button",
      rawSteps: Number(this.data.card.rawSteps) || 0,
      highlightType: this.data.card.highlight.type,
    }, "pages/share/share");
    return {
      ...buildAppMessageShare("card", this.data.shareCoverImage || SHARE_COVER_IMAGE, {
        steps: this.data.card.rawStepsDisplay,
        qi: this.data.card.qiGainedDisplay,
        realm: this.data.card.currentRealm,
        streakDays: this.data.card.streakDays,
        highlightType: this.data.card.highlight.type,
      }),
      imageUrl: this.data.shareCoverImage || SHARE_COVER_IMAGE,
    };
  },

  onShareTimeline() {
    trackEvent("share_intent", {
      shareSource: "card_timeline",
      triggerSource: "timeline",
      highlightType: this.data.card.highlight.type,
    }, "pages/share/share");
    return {
      ...buildTimelineShare("card_timeline", this.data.shareCoverImage || SHARE_COVER_IMAGE, {
        steps: this.data.card.rawStepsDisplay,
        qi: this.data.card.qiGainedDisplay,
        realm: this.data.card.currentRealm,
        streakDays: this.data.card.streakDays,
        highlightType: this.data.card.highlight.type,
      }),
      query: "fromShare=1&shareSource=card_timeline",
    };
  },
});
