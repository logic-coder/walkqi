const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const indexPath = path.join(root, "miniprogram", "pages", "index", "index.js");

function loadHomePage() {
  let pageConfig = null;
  const originalPage = global.Page;
  global.Page = (config) => {
    pageConfig = config;
  };
  try {
    delete require.cache[require.resolve(indexPath)];
    require(indexPath);
  } finally {
    if (originalPage) {
      global.Page = originalPage;
    } else {
      delete global.Page;
    }
  }
  return pageConfig;
}

function buildHighlight(overrides = {}, previousView = {}, cultivateResult = {}) {
  const page = loadHomePage();
  const context = {
    data: {
      validSteps: 10000,
      validStepsDisplay: "一万",
      qiGained: 0,
      streakDays: 16,
      streakDaysDisplay: "16",
      currentRealm: "炼气十层",
      activeTitleName: "步履初稳",
      techniqueName: "步虚引气诀",
      techniqueDay: 3,
      hasEncounter: false,
      encounterTitle: "",
      ...overrides,
    },
  };
  return page.buildSyncResultHighlight.call(context, {
    previousView: {
      currentRealm: "炼气九层",
      techniqueDay: 2,
      hasEncounter: false,
      ...previousView,
    },
    cultivateResult: {
      deltaQi: 100,
      titleUnlockedIds: [],
      ...cultivateResult,
    },
    rawSteps: 10000,
    syncSource: "manual",
  });
}

test("small realm breakthrough keeps generic subtitle", () => {
  const highlight = buildHighlight({ currentRealm: "炼气十层" }, { currentRealm: "炼气九层" });

  assert.equal(highlight.type, "realm_up");
  assert.equal(highlight.title, "突破到炼气十层");
  assert.equal(highlight.subtitle, "今日步数，炼成修为");
});

test("major realm breakthrough uses short dedicated subtitle", () => {
  const highlight = buildHighlight({ currentRealm: "筑基初期" }, { currentRealm: "炼气十三层" });

  assert.equal(highlight.type, "realm_up");
  assert.equal(highlight.title, "突破到筑基初期");
  assert.equal(highlight.subtitle, "根基初稳，心息沉定");
});

test("unknown realm and non-realm highlights keep generic subtitle", () => {
  const unknown = buildHighlight({ currentRealm: "未知境界" }, { currentRealm: "炼气十三层" });
  const titleUnlock = buildHighlight(
    { currentRealm: "炼气十层" },
    { currentRealm: "炼气十层" },
    { titleUnlockedIds: ["three_day_steps"] },
  );

  assert.equal(unknown.subtitle, "今日步数，炼成修为");
  assert.equal(titleUnlock.type, "title_unlock");
  assert.equal(titleUnlock.subtitle, "今日步数，炼成修为");
});

test("major realm breakthrough subtitles are short enough for compact surfaces", () => {
  const source = fs.readFileSync(indexPath, "utf8");
  const subtitles = [
    "根基初稳，心息沉定",
    "丹意初凝，灵气归炉",
    "灵台生光，神识初明",
    "一念入微，天地回应",
    "虚明在身，万象入怀",
    "气合天地，行止成境",
    "道意临风，长路归心",
  ];

  for (const subtitle of subtitles) {
    assert.ok(source.includes(subtitle), `${subtitle} should be defined`);
    assert.ok(subtitle.length <= 12, `${subtitle} should fit compact result surfaces`);
  }
});
