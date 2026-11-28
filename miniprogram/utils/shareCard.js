const { formatFriendlyNumber, getRealmProgress } = require("./cultivation");
const { formatChinaDate } = require("./shared/date");

const SHARE_CODE_PATH = "/images/miniprogram-code.png";
const COVER_SIZE = { width: 1000, height: 800 };
const POSTER_SIZE = { width: 1000, height: 1400 };
const DEFAULT_HIGHLIGHT = {
  type: "none",
  title: "",
  subtitle: "",
  metrics: {},
  shareable: false,
};

function isRecord(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function formatMetric(value) {
  return formatFriendlyNumber(Number(value) || 0);
}

function formatRawSteps(value) {
  const steps = Math.max(Math.floor(Number(value) || 0), 0);
  return String(steps).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function hasRecoveryMarker(highlight) {
  return Boolean(highlight && (highlight.recovered === true || highlight.source === "recovery"));
}

function normalizeHighlight(highlight, currentRealm) {
  if (!isRecord(highlight) || hasRecoveryMarker(highlight) || highlight.shareable !== true) {
    return { ...DEFAULT_HIGHLIGHT };
  }
  if (["none", "steps"].includes(highlight.type) || !highlight.title) {
    return { ...DEFAULT_HIGHLIGHT };
  }
  return {
    ...DEFAULT_HIGHLIGHT,
    ...highlight,
    title: highlight.type === "realm_up" ? "境界突破" : String(highlight.title),
    subtitle: String(highlight.subtitle || ""),
    currentRealm: String(currentRealm || ""),
  };
}

function hasDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

function toChinaDate(value) {
  if (hasDate(value)) return String(value);
  const time = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isFinite(time) ? formatChinaDate(time) : "";
}

function versionsMatch(left, right) {
  return left != null && right != null && left === right;
}

function buildShareCard(snapshot = {}, profile = null, today = formatChinaDate()) {
  const cache = isRecord(snapshot) && snapshot.date === today ? snapshot : {};
  const hasCachedToday = cache.date === today;
  const cloud = isRecord(profile) ? profile : null;
  const cloudShareCard = cloud && isRecord(cloud.shareCard) ? cloud.shareCard : null;
  const recordPresent = Boolean(cloud && isRecord(cloud.todayRecord));
  const recordDate = recordPresent && cloud.todayRecord.date;
  const profileDate = cloud && toChinaDate(cloud.serverDate);
  const shareCardIsCurrent = Boolean(cloudShareCard
    && cloudShareCard.date === today
    && versionsMatch(cloudShareCard.growthVersion, cloud.growthVersion)
    && (!profileDate || profileDate === today));
  const recordIsToday = recordPresent
    && (!hasDate(recordDate) || recordDate === today)
    && (!profileDate || profileDate === today);
  const cloudExplicitlyHasNoToday = Boolean(cloud
    && ((Object.prototype.hasOwnProperty.call(cloud, "todayRecord") && !recordIsToday && !shareCardIsCurrent)
      || (profileDate && profileDate !== today)));
  const hasTodayData = recordIsToday || shareCardIsCurrent || (hasCachedToday && !cloudExplicitlyHasNoToday);
  const record = recordIsToday ? cloud.todayRecord : {};
  const trustedShareCard = shareCardIsCurrent ? cloudShareCard : {};
  const source = { ...cache, ...trustedShareCard, ...record };
  const rawSteps = hasTodayData ? Number(source.rawSteps) || 0 : 0;
  const validSteps = hasTodayData
    ? Number(source.validSteps) || Math.min(rawSteps, 20000)
    : 0;
  const qiGained = hasTodayData ? Number(source.qiGained) || 0 : 0;
  const totalQi = cloud ? Number(cloud.totalQi) || 0 : 0;
  const realmProgress = getRealmProgress(totalQi);
  const currentRealm = hasTodayData
    ? String(record.realm || source.currentRealm || (cloud && cloud.currentRealm) || "未记录")
    : "未记录";
  const nextRealmName = hasTodayData
    ? String((cloud && cloud.totalQi != null && realmProgress.next && realmProgress.next.name)
      || source.nextRealmName
      || "未记录")
    : "未记录";
  const remainingQi = hasTodayData
    ? (cloud && cloud.totalQi != null ? realmProgress.remainingQi : Number(source.remainingQi) || 0)
    : 0;
  // 缓存里的展示串只有在缓存属于今天、且与云端同一成长版本时才可复用；
  // 否则按当前数值重算，避免把旧数字套在新记录上。
  const cacheNumbersMatch = hasCachedToday
    && (!cloud || versionsMatch(cache.growthVersion, cloud.growthVersion));
  const rawStepsDisplay = hasTodayData ? formatRawSteps(rawSteps) : "0";
  const qiGainedDisplay = hasTodayData
    ? String((shareCardIsCurrent && cloudShareCard.qiGainedDisplay)
      || (cacheNumbersMatch ? cache.qiGainedDisplay : "")
      || formatMetric(qiGained))
    : "0";
  const nextRealmProgressText = !hasTodayData
    ? "未记录"
    : remainingQi > 0
      ? `还需 ${formatMetric(remainingQi)} 灵气`
      : (nextRealmName.includes("最高境界") || !realmProgress.next ? "已达最高境界" : "未记录");
  let candidateHighlight;
  if (!cloud) {
    candidateHighlight = cache.syncResultHighlight || cache.highlight;
  } else {
    const cacheHighlightIsCurrent = hasCachedToday && versionsMatch(cache.growthVersion, cloud.growthVersion);
    const recordHighlightIsCurrent = recordIsToday && versionsMatch(record.growthVersion, cloud.growthVersion);
    candidateHighlight = (shareCardIsCurrent && (cloudShareCard.syncResultHighlight || cloudShareCard.highlight))
      || (recordHighlightIsCurrent && (record.syncResultHighlight || record.highlight))
      || (cacheHighlightIsCurrent && (cache.syncResultHighlight || cache.highlight));
  }
  const highlight = hasTodayData ? normalizeHighlight(candidateHighlight, currentRealm) : { ...DEFAULT_HIGHLIGHT };

  return {
    date: today,
    alias: String((cloud && cloud.alias) || cache.alias || "行者"),
    profileVersion: (cloud && cloud.profileVersion) != null ? cloud.profileVersion : cache.profileVersion || "",
    growthVersion: (cloud && cloud.growthVersion) != null ? cloud.growthVersion : cache.growthVersion || "",
    serverDate: (cloud && cloud.serverDate) || cache.serverDate || today,
    hasTodayData,
    rawSteps,
    rawStepsDisplay,
    validSteps,
    qiGained,
    qiGainedDisplay,
    streakDays: hasTodayData
      ? Number((cloud && cloud.streakDays) != null ? cloud.streakDays : source.streakDays) || 0
      : 0,
    currentRealm,
    nextRealmName,
    remainingQi,
    nextRealmProgressText,
    highlight,
    hasHighlight: highlight.type !== "none",
    realmUpHighlight: highlight.type === "realm_up",
  };
}

function measureText(ctx, text, fontSize) {
  if (ctx.measureText) {
    const measured = ctx.measureText(String(text));
    if (measured && Number.isFinite(Number(measured.width))) return Number(measured.width);
  }
  return Array.from(String(text)).reduce((sum, char) => sum + (/[\u3400-\u9fff]/.test(char) ? fontSize : fontSize * 0.56), 0);
}

function wrapText(ctx, text, maxWidth, fontSize) {
  const lines = [];
  let line = "";
  for (const char of Array.from(String(text || ""))) {
    const next = line + char;
    if (line && measureText(ctx, next, fontSize) > maxWidth) {
      lines.push(line);
      line = char;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function setTextStyle(ctx, color, size, align = "left", weight = "normal") {
  ctx.setFillStyle(color);
  ctx.setFontSize(size);
  ctx.setTextAlign(align);
}

function drawImageIfAvailable(ctx, image, x, y, width, height) {
  if (image && image.path && ctx.drawImage) {
    ctx.drawImage(image.path, x, y, width, height);
  }
}

function drawHighlight(ctx, card, x, y, width, compact = false) {
  if (!card.hasHighlight) return;
  const height = compact ? 42 : 64;
  ctx.setFillStyle("#e5f3eb");
  ctx.fillRect(x, y, width, height);
  drawBoundedText(ctx, card.highlight.title, x + 14, y + (compact ? 17 : 22), width - 28, height - 8, compact ? 20 : 24, {
    color: "#12886d",
    weight: "bold",
    minSize: compact ? 12 : 14,
    maxLines: 2,
  });
}

function drawMetricRow(ctx, label, value, x, y, width, compact = false) {
  const height = compact ? 26 : 46;
  ctx.setFillStyle("#fffef9");
  ctx.fillRect(x, y, width, height - 4);
  drawBoundedText(ctx, label, x + 12, y + (compact ? 7 : 8), width * 0.34, height - 8, compact ? 14 : 19, {
    color: "#5f7472",
    minSize: compact ? 10 : 12,
    maxLines: 2,
  });
  drawBoundedText(ctx, value, x + width - 12, y + (compact ? 7 : 8), width * 0.62, height - 8, compact ? 15 : 21, {
    color: "#12886d",
    align: "right",
    weight: "bold",
    minSize: compact ? 10 : 12,
    maxLines: 2,
  });
}

function drawBoundedText(ctx, text, x, y, maxWidth, maxHeight, baseSize, options = {}) {
  const value = String(text == null ? "" : text);
  const maxLines = options.maxLines || 1;
  const minSize = options.minSize || 12;
  let chosenSize = minSize;
  let lines = [];
  for (let size = baseSize; size >= minSize; size -= 1) {
    setTextStyle(ctx, options.color || "#17352f", size, options.align || "left", options.weight || "normal");
    const candidateLines = wrapText(ctx, value, maxWidth, size);
    if (candidateLines.length <= maxLines && candidateLines.length * size * 1.18 <= maxHeight) {
      chosenSize = size;
      lines = candidateLines;
      break;
    }
  }
  if (!lines.length) {
    chosenSize = minSize;
    setTextStyle(ctx, options.color || "#17352f", chosenSize, options.align || "left", options.weight || "normal");
    lines = wrapText(ctx, value, maxWidth, chosenSize).slice(0, maxLines);
    let lastLine = lines[lines.length - 1] || "";
    while (lastLine && measureText(ctx, `${lastLine}…`, chosenSize) > maxWidth) {
      lastLine = Array.from(lastLine).slice(0, -1).join("");
    }
    lines[lines.length - 1] = `${lastLine}…`;
  }
  setTextStyle(ctx, options.color || "#17352f", chosenSize, options.align || "left", options.weight || "normal");
  lines.forEach((line, index) => ctx.fillText(line, x, y + chosenSize + (index * chosenSize * 1.18)));
}

function drawNumber(ctx, value, x, y, maxWidth, baseSize, minSize) {
  let chosenSize = minSize;
  let lines = [];
  for (let size = baseSize; size >= minSize; size -= 1) {
    setTextStyle(ctx, "#17352f", size, "left");
    const candidateLines = wrapText(ctx, value, maxWidth, size);
    if (candidateLines.length <= 2) {
      chosenSize = size;
      lines = candidateLines;
      break;
    }
  }
  if (!lines.length) {
    setTextStyle(ctx, "#17352f", chosenSize, "left");
    lines = wrapText(ctx, value, maxWidth, chosenSize);
  }
  setTextStyle(ctx, "#17352f", chosenSize, "left");
  lines.forEach((line, index) => ctx.fillText(line, x, y + chosenSize + (index * chosenSize * 1.08)));
}

function drawShareCanvas(ctx, card, codeImage, compact) {
  const width = 500;
  const height = compact ? 400 : 700;
  ctx.setFillStyle("#eef7f2");
  ctx.fillRect(0, 0, width, height);
  ctx.setFillStyle("#d7eee3");
  ctx.fillRect(0, 0, width, 9);
  const titleY = compact ? 30 : 36;
  drawBoundedText(ctx, "今日步数修行记录", 30, titleY, 440, compact ? 34 : 38, compact ? 25 : 30, {
    color: "#17352f",
    weight: "bold",
    minSize: 18,
    maxLines: 1,
  });
  const aliasY = compact ? 70 : 82;
  drawBoundedText(ctx, `道号 · ${card.alias}`, 30, aliasY, 440, compact ? 38 : 44, compact ? 17 : 20, {
    color: "#5f7472",
    minSize: compact ? 11 : 12,
    maxLines: 2,
  });
  drawHighlight(ctx, card, 30, compact ? 116 : 132, 440, compact);
  drawBoundedText(ctx, "今日步数", 30, compact ? 168 : 218, 440, 30, compact ? 18 : 22, {
    color: "#5f7472",
    minSize: 14,
    maxLines: 1,
  });
  drawNumber(ctx, card.rawStepsDisplay, 30, compact ? 202 : 278, 390, compact ? 46 : 92, 12);
  drawBoundedText(ctx, "步", 440, compact ? 214 : 298, 40, 36, compact ? 20 : 28, {
    color: "#12886d",
    align: "right",
    minSize: 14,
    maxLines: 1,
  });

  const rows = [
    ["当前境界", card.currentRealm],
    ["连续记录", `${card.streakDays} 天`],
    ["今日获得", `${card.qiGainedDisplay} 灵气`],
    ["下一境界", card.nextRealmProgressText],
  ].filter(([label]) => !(card.realmUpHighlight && label === "当前境界"));
  const metricsY = compact ? 258 : 400;
  const rowGap = compact ? 31 : 50;
  rows.forEach(([label, value], index) => drawMetricRow(ctx, label, value, 30, metricsY + index * rowGap, 440, compact));

  if (!compact) {
    ctx.setFillStyle("#d7eee3");
    ctx.fillRect(30, 620, 440, 1);
    drawBoundedText(ctx, "走路涨修为", 30, 642, 350, 42, 20, {
      color: "#12886d",
      minSize: 14,
      maxLines: 2,
    });
    drawImageIfAvailable(ctx, codeImage, 414, 622, 58, 58);
  }
}

function getVerifiedShareCode(wxApi) {
  return new Promise((resolve) => {
    if (!wxApi.getImageInfo) return resolve(null);
    wxApi.getImageInfo({
      src: SHARE_CODE_PATH,
      success: (result) => resolve(result && result.path ? { path: result.path } : null),
      fail: () => resolve(null),
    });
  });
}

function renderCanvas(wxApi, page, canvasId, card, size, codeImage, compact) {
  return new Promise((resolve, reject) => {
    try {
      const ctx = wxApi.createCanvasContext(canvasId, page);
      drawShareCanvas(ctx, card, codeImage, compact);
      ctx.draw(false, () => {
        wxApi.canvasToTempFilePath({
          canvasId,
          width: compact ? 500 : 500,
          height: compact ? 400 : 700,
          destWidth: size.width,
          destHeight: size.height,
          success: (result) => result && result.tempFilePath
            ? resolve(result.tempFilePath)
            : reject(new Error("未生成图片文件")),
          fail: reject,
        }, page);
      });
    } catch (err) {
      reject(err);
    }
  });
}

async function generateShareImages(wxApi, page, card) {
  const codeImage = await getVerifiedShareCode(wxApi);
  const [cover, poster] = await Promise.allSettled([
    renderCanvas(wxApi, page, "shareCoverCanvas", card, COVER_SIZE, codeImage, true),
    renderCanvas(wxApi, page, "sharePosterCanvas", card, POSTER_SIZE, codeImage, false),
  ]);
  return {
    coverPath: cover.status === "fulfilled" ? cover.value : "",
    posterPath: poster.status === "fulfilled" ? poster.value : "",
    coverError: cover.status === "rejected" ? cover.reason : null,
    posterError: poster.status === "rejected" ? poster.reason : null,
    codeAvailable: Boolean(codeImage),
  };
}

function isImageAvailable(wxApi, path) {
  return new Promise((resolve) => {
    if (!path || !wxApi.getImageInfo) return resolve(false);
    wxApi.getImageInfo({
      src: path,
      success: () => resolve(true),
      fail: () => resolve(false),
    });
  });
}

async function fetchShareProfile(wxApi) {
  if (!wxApi.cloud || !wxApi.cloud.callFunction) return null;
  const response = await wxApi.cloud.callFunction({ name: "getProfile", data: {} });
  const result = response && response.result ? response.result : {};
  if (!result.success || !isRecord(result.data)) return null;
  return result.data;
}

module.exports = {
  COVER_SIZE,
  POSTER_SIZE,
  SHARE_CODE_PATH,
  buildShareCard,
  formatRawSteps,
  fetchShareProfile,
  generateShareImages,
  hasRecoveryMarker,
  isImageAvailable,
  normalizeHighlight,
  versionsMatch,
};
