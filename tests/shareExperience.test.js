const test = require("node:test");
const assert = require("node:assert/strict");
const { formatChinaDate } = require("../shared/date");
const shareCard = require("../miniprogram/utils/shareCard");

const sharePagePath = require.resolve("../miniprogram/pages/share/share");

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function createHarness(options = {}) {
  const storage = new Map(Object.entries(options.storage || {}));
  const drawCalls = [];
  const canvasCalls = [];
  const savedPaths = [];
  const modals = [];
  const invalidPaths = new Set(options.invalidPaths || []);
  let generated = 0;
  let openSettingCount = 0;
  let toastCount = 0;
  let definition;

  const wxApi = {
    getStorageSync(key) { return storage.get(key); },
    setStorageSync(key, value) { storage.set(key, value); },
    showShareMenu() {},
    getImageInfo({ src, success, fail }) {
      if (src === shareCard.SHARE_CODE_PATH || invalidPaths.has(src)) {
        fail({ errMsg: "getImageInfo:fail" });
        return;
      }
      success({ path: src });
    },
    createCanvasContext(canvasId) {
      let fontSize = 16;
      const context = {
        setFillStyle() {},
        setFontSize(value) { fontSize = value; },
        setTextAlign() {},
        fillRect() {},
        fillText(text, x, y) { drawCalls.push({ canvasId, text: String(text), x, y, fontSize }); },
        measureText(text) {
          const width = Array.from(String(text)).reduce((sum, char) => sum + (/^[\u3400-\u9fff]$/.test(char) ? fontSize : fontSize * 0.56), 0);
          return { width };
        },
        drawImage(path, x, y, width, height) { drawCalls.push({ canvasId, image: path, x, y, width, height }); },
        draw(_reserve, callback) { queueMicrotask(callback); },
      };
      return context;
    },
    canvasToTempFilePath(args) {
      canvasCalls.push({ canvasId: args.canvasId, width: args.destWidth, height: args.destHeight });
      if (options.failCover && args.canvasId === "shareCoverCanvas") {
        args.fail({ errMsg: "canvasToTempFilePath:fail" });
        return;
      }
      if (options.failPoster && args.canvasId === "sharePosterCanvas") {
        args.fail({ errMsg: "canvasToTempFilePath:fail" });
        return;
      }
      generated += 1;
      args.success({ tempFilePath: `temp:${args.canvasId}:${generated}` });
    },
    saveImageToPhotosAlbum({ filePath, success, fail }) {
      savedPaths.push(filePath);
      if (options.denyAlbum) fail({ errMsg: "saveImageToPhotosAlbum:fail auth deny" });
      else success({});
    },
    showModal(args) { modals.push(args); },
    openSetting() { openSettingCount += 1; },
    showToast() { toastCount += 1; },
    cloud: {
      callFunction(args) {
        if (args.name !== "getProfile") return Promise.resolve({ result: { success: true } });
        if (options.profileRequests) return options.profileRequests.shift().promise;
        return Promise.resolve({ result: { success: true, data: options.profile || null } });
      },
    },
  };

  global.wx = wxApi;
  global.getApp = () => ({ globalData: { env: "" } });
  global.Page = (page) => { definition = page; };
  delete require.cache[sharePagePath];
  require(sharePagePath);

  const page = Object.create(definition);
  page.data = structuredClone(definition.data);
  page.setData = function setData(update) { Object.assign(this.data, update); };
  return {
    page,
    wx: wxApi,
    storage,
    drawCalls,
    canvasCalls,
    savedPaths,
    modals,
    get openSettingCount() { return openSettingCount; },
    get toastCount() { return toastCount; },
    invalidPaths,
  };
}

async function waitFor(predicate, message) {
  for (let i = 0; i < 80; i += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 2));
  }
  assert.fail(message || "condition was not reached");
}

function todaySnapshot(overrides = {}) {
  return {
    date: formatChinaDate(),
    rawSteps: 12345,
    validSteps: 12345,
    rawStepsDisplay: "12,345",
    qiGained: 8123,
    qiGainedDisplay: "8,123",
    currentRealm: "筑基初期",
    streakDays: 9,
    nextRealmName: "筑基中期",
    remainingQi: 500,
    ...overrides,
  };
}

function profile(overrides = {}) {
  const date = formatChinaDate();
  const result = {
    alias: "云端行者",
    profileVersion: 3,
    growthVersion: 8,
    serverDate: date,
    totalQi: 151000,
    currentRealm: "筑基初期",
    streakDays: 11,
    todayRecord: {
      date,
      rawSteps: 12345,
      validSteps: 12345,
      qiGained: 8123,
      realm: "筑基初期",
    },
    ...overrides,
  };
  if (!overrides.shareCard) {
    result.shareCard = {
      date,
      rawSteps: 12345,
      validSteps: 12345,
      qiGained: 8123,
      currentRealm: "筑基初期",
      streakDays: result.streakDays,
      nextRealmName: "筑基中期",
      remainingQi: 500,
      alias: result.alias,
      profileVersion: result.profileVersion,
      growthVersion: result.growthVersion,
    };
  }
  return result;
}

test("过期快照和云端无今日记录都不会冒充今天", () => {
  const oldCard = shareCard.buildShareCard({
    date: "2026-11-04",
    rawSteps: 25000,
    currentRealm: "大乘圆满",
  }, null, "2026-11-05");
  assert.equal(oldCard.hasTodayData, false);
  assert.equal(oldCard.rawSteps, 0);
  assert.equal(oldCard.currentRealm, "未记录");

  const confirmedEmpty = shareCard.buildShareCard(todaySnapshot(), {
    serverDate: "2026-11-05",
    todayRecord: null,
  }, "2026-11-05");
  assert.equal(confirmedEmpty.hasTodayData, false);
  assert.equal(confirmedEmpty.rawSteps, 0);
});

test("先显示当日缓存，再用getProfile的新道号和版本重绘", async () => {
  const today = formatChinaDate();
  const harness = createHarness({
    storage: { todayCultivation: todaySnapshot({ alias: "本地道号" }) },
    profile: profile({ alias: "新道号", profileVersion: 4, growthVersion: 9 }),
  });
  harness.page.onShow();
  assert.equal(harness.page.data.card.alias, "本地道号");
  await waitFor(() => harness.page.data.card.alias === "新道号", "cloud profile did not reconcile");
  await waitFor(() => Boolean(harness.page.data.posterTempPath), "poster was not generated");
  assert.equal(harness.page.data.card.profileVersion, 4);
  assert.equal(harness.page.data.card.growthVersion, 9);
  assert.equal(harness.storage.get("todayCultivation").date, today);
  assert.deepEqual(harness.page.data.shareCard, harness.page.data.todayCultivation);
  assert.deepEqual(harness.canvasCalls.filter((call) => call.canvasId === "shareCoverCanvas").at(-1), {
    canvasId: "shareCoverCanvas", width: 1000, height: 800,
  });
  assert.deepEqual(harness.canvasCalls.filter((call) => call.canvasId === "sharePosterCanvas").at(-1), {
    canvasId: "sharePosterCanvas", width: 1000, height: 1400,
  });
});

test("较旧的getProfile回调不能覆盖较新的改名结果", async () => {
  const first = deferred();
  const second = deferred();
  const harness = createHarness({
    storage: { todayCultivation: todaySnapshot() },
    profileRequests: [first, second],
  });
  harness.page.onShow();
  harness.page.onShow();
  second.resolve({ result: { success: true, data: profile({ alias: "第二次改名" }) } });
  await waitFor(() => harness.page.data.card.alias === "第二次改名", "new profile callback did not apply");
  first.resolve({ result: { success: true, data: profile({ alias: "旧道号" }) } });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(harness.page.data.card.alias, "第二次改名");
});

test("海报生成失败保留独立封面并可重试", async () => {
  const harness = createHarness({ failPoster: true });
  harness.page._today = formatChinaDate();
  harness.page._requestGeneration = 1;
  harness.page.applyCard(shareCard.buildShareCard(todaySnapshot(), null), 1);
  await waitFor(() => harness.page.data.posterError, "poster failure state was not shown");
  assert.match(harness.page.data.shareCoverImage, /^temp:shareCoverCanvas:/);
  assert.notEqual(harness.page.data.shareCoverImage, harness.page.data.posterTempPath);
  assert.equal(harness.page.data.posterTempPath, "");

  harness.wx.canvasToTempFilePath = createHarnessCanvasRetry(harness, false);
  await harness.page.onRetryGenerate();
  assert.match(harness.page.data.posterTempPath, /^temp:sharePosterCanvas:/);
  assert.equal(harness.page.data.posterError, false);
});

test("封面生成失败回退静态资源但不会将其当作海报", async () => {
  const harness = createHarness({ failCover: true });
  harness.page._today = formatChinaDate();
  harness.page._requestGeneration = 1;
  harness.page.applyCard(shareCard.buildShareCard(todaySnapshot(), null), 1);
  await waitFor(() => Boolean(harness.page.data.posterTempPath), "poster did not survive cover generation failure");
  assert.equal(harness.page.data.shareCoverImage, "/images/share-cover.png");
  assert.match(harness.page.data.posterTempPath, /^temp:sharePosterCanvas:/);
  assert.notEqual(harness.page.data.posterTempPath, harness.page.data.shareCoverImage);
});

function createHarnessCanvasRetry(harness) {
  let generated = 100;
  return function canvasToTempFilePath(args) {
    harness.canvasCalls.push({ canvasId: args.canvasId, width: args.destWidth, height: args.destHeight });
    generated += 1;
    args.success({ tempFilePath: `temp:${args.canvasId}:${generated}` });
  };
}

test("过期临时海报会重新生成，且只保存海报画布", async () => {
  const harness = createHarness({ invalidPaths: ["temp:old-poster"] });
  harness.page._today = formatChinaDate();
  harness.page._requestGeneration = 1;
  harness.page._card = shareCard.buildShareCard(todaySnapshot(), null);
  harness.page.data.card = harness.page._card;
  harness.page.data.posterTempPath = "temp:old-poster";
  await harness.page.onSavePoster();
  assert.equal(harness.savedPaths.length, 1);
  assert.match(harness.savedPaths[0], /^temp:sharePosterCanvas:/);
  assert.equal(harness.savedPaths.some((path) => path.includes("shareCoverCanvas")), false);
});

test("相册拒绝后提供设置入口，不提示分享或保存成功", async () => {
  const harness = createHarness({ denyAlbum: true });
  harness.page._today = formatChinaDate();
  harness.page._requestGeneration = 1;
  harness.page._card = shareCard.buildShareCard(todaySnapshot(), null);
  harness.page.data.card = harness.page._card;
  harness.page.data.posterTempPath = "temp:poster-valid";
  await harness.page.onSavePoster();
  assert.equal(harness.modals.length, 1);
  harness.modals[0].success({ confirm: true });
  assert.equal(harness.openSettingCount, 1);
  assert.equal(harness.toastCount, 0);
});

test("长道号和大步数绘制完整换行，突破亮点不重复境界名", async () => {
  const alias = "长名行者甲乙丙丁戊己庚辛壬癸天地玄黄宇宙洪荒日月盈昃辰宿列张";
  // 展示串一律由数值重算，因此用 16 位安全整数制造封面上的强制换行。
  const stepCount = 1234567890123456;
  const card = shareCard.buildShareCard(todaySnapshot({
    alias,
    rawSteps: stepCount,
    syncResultHighlight: {
      type: "realm_up",
      title: "突破到筑基初期",
      subtitle: "根基初稳，心息沉定",
      shareable: true,
    },
  }), null);
  assert.equal(card.highlight.title, "境界突破");
  assert.notEqual(card.highlight.title, `突破到${card.currentRealm}`);
  const harness = createHarness();
  const images = await shareCard.generateShareImages(harness.wx, {}, card);
  assert.ok(images.posterPath);
  for (const canvasId of ["shareCoverCanvas", "sharePosterCanvas"]) {
    const text = harness.drawCalls.filter((call) => call.canvasId === canvasId && call.text).map((call) => call.text).join("");
    assert.ok(text.includes(alias), `${canvasId} lost part of the alias`);
    assert.ok(text.includes(shareCard.formatRawSteps(stepCount)), `${canvasId} lost part of the step count`);
    assert.ok(text.includes("境界突破"));
    assert.ok(harness.drawCalls.filter((call) => call.canvasId === canvasId).every((call) => call.y < (canvasId === "shareCoverCanvas" ? 400 : 700)));
  }
  assert.equal(images.codeAvailable, false);
});

test("补录来源的亮点不进入分享卡", () => {
  for (const highlight of [
    { type: "encounter", title: "奇遇", shareable: true, recovered: true },
    { type: "title_unlock", title: "称号", shareable: true, source: "recovery" },
  ]) {
    const card = shareCard.buildShareCard(todaySnapshot({ syncResultHighlight: highlight }), null);
    assert.equal(card.hasHighlight, false);
  }
});

test("云端对账仅复用date与growthVersion同时匹配的亮点", () => {
  const date = formatChinaDate();
  const highlight = { type: "encounter", title: "今日奇遇", shareable: true };
  const cache = todaySnapshot({ growthVersion: 8, syncResultHighlight: highlight });
  const currentProfile = profile({ growthVersion: 8 });
  assert.equal(shareCard.buildShareCard(cache, currentProfile, date).hasHighlight, true);

  const changedGrowth = profile({ growthVersion: 9 });
  assert.equal(shareCard.buildShareCard(cache, changedGrowth, date).hasHighlight, false);
  const changedDate = profile({
    serverDate: "2026-11-06",
    shareCard: { ...currentProfile.shareCard, date: "2026-11-06", growthVersion: 8 },
  });
  assert.equal(shareCard.buildShareCard(cache, changedDate, date).hasTodayData, false);
  assert.equal(shareCard.buildShareCard(cache, changedDate, date).hasHighlight, false);
});

test("getProfile.shareCard自身日期或growthVersion不匹配时不作为今日卡片", () => {
  const date = formatChinaDate();
  const currentProfile = profile({
    todayRecord: null,
    shareCard: {
      ...profile().shareCard,
      date: "2026-11-04",
      growthVersion: 7,
      highlight: { type: "encounter", title: "过期奇遇", shareable: true },
    },
  });
  const card = shareCard.buildShareCard({}, currentProfile, date);
  assert.equal(card.hasTodayData, false);
  assert.equal(card.hasHighlight, false);
});
