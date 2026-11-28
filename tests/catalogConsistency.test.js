const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const frontend = require("../miniprogram/utils/cultivation");
const cloud = require("../cloudfunctions/cultivateToday/cultivationLogic");

function ids(list) {
  return list.map((item) => item.id);
}

function extractStringArray(source, constName) {
  const pattern = new RegExp(`const\\s+${constName}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
  const match = source.match(pattern);
  assert.ok(match, `${constName} should exist`);
  const values = [];
  const valuePattern = /"([^"]+)"/g;
  let valueMatch = valuePattern.exec(match[1]);
  while (valueMatch) {
    values.push(valueMatch[1]);
    valueMatch = valuePattern.exec(match[1]);
  }
  return values;
}

function cssBlock(source, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = source.match(new RegExp(`${escaped}\\s*{([\\s\\S]*?)}`));
  assert.ok(match, `${selector} should exist`);
  return match[1];
}

test("frontend cultivation formulas and catalogs stay aligned with cloud settlement logic", () => {
  for (const steps of [0, 6000, 8231, 12000, 20000, 25000]) {
    assert.equal(frontend.calcQi(steps), cloud.calcQi(steps), `calcQi drift at ${steps} steps`);
  }

  assert.deepEqual(frontend.REALMS, cloud.REALMS);
  assert.deepEqual(frontend.NORMAL_TECHNIQUES, cloud.NORMAL_TECHNIQUES);
  assert.deepEqual(frontend.RARE_TECHNIQUES, cloud.RARE_TECHNIQUES);
  assert.deepEqual(ids(frontend.TITLES), ids(cloud.TITLES));
});

test("technique catalogs include retention themes and rare directions", () => {
  for (const item of frontend.NORMAL_TECHNIQUES) {
    assert.equal(typeof item.theme, "string");
    assert.ok(item.theme.length >= 4);
  }
  for (const item of frontend.RARE_TECHNIQUES) {
    assert.equal(typeof item.direction, "string");
    assert.ok(item.direction.length >= 4);
  }
});

test("preference update whitelist stays aligned with available titles and rare techniques", () => {
  const source = fs.readFileSync(
    path.join(__dirname, "..", "cloudfunctions", "updateProfilePreference", "index.js"),
    "utf8",
  );

  assert.match(source, /require\("\.\/shared\/cultivationLogic"\)/);
  const deployed = require("../cloudfunctions/updateProfilePreference/shared/cultivationLogic");
  assert.deepEqual(ids(deployed.RARE_TECHNIQUES), ids(cloud.RARE_TECHNIQUES));
  assert.deepEqual(ids(deployed.TITLES), ids(cloud.TITLES));
  assert.match(source, /user\.unlockedTitleIds\?\.includes\(event\.id\)/);
  assert.match(source, /user\.ownedRareTechniqueIds\?\.includes\(event\.id\)/);
});

test("getProfile returns the same expanded realm catalog shape", () => {
  const source = fs.readFileSync(
    path.join(__dirname, "..", "cloudfunctions", "getProfile", "index.js"),
    "utf8",
  );

  assert.match(source, /buildProfile/);
  const deployed = require("../cloudfunctions/getProfile/shared/cultivationLogic");
  assert.deepEqual(deployed.REALMS, frontend.REALMS);
});

test("realm progress handles boundaries and the capped highest realm", () => {
  assert.equal(frontend.getRealmProgress(0).percent, 0);
  assert.equal(frontend.getRealmProgress(2000).current.name, frontend.REALMS[1].name);
  assert.equal(frontend.getRealmProgress(4999).next.name, frontend.REALMS[2].name);

  const capped = frontend.getRealmProgress(8000000);
  assert.equal(capped.current.name, frontend.REALMS[frontend.REALMS.length - 1].name);
  assert.equal(capped.next, null);
  assert.equal(capped.percent, 100);
  assert.equal(capped.remainingQi, 0);
});

test("realm group lookup reuses the realm catalog", () => {
  assert.equal(frontend.getRealmGroup("炼气十层"), "炼气");
  assert.equal(frontend.getRealmGroup("筑基初期"), "筑基");
  assert.equal(frontend.getRealmGroup("未知境界"), "");
});

test("realm catalog covers the long-term cultivation path with retention-paced thresholds", () => {
  assert.equal(frontend.REALMS[0].name, "炼气一层");
  assert.equal(frontend.REALMS[0].group, "炼气");
  assert.equal(frontend.REALMS.at(-1).name, "大乘圆满");
  assert.equal(frontend.REALMS.at(-1).group, "大乘");
  assert.equal(frontend.REALMS.at(-1).minQi, 8000000);

  const groups = Array.from(new Set(frontend.REALMS.map((item) => item.group)));
  assert.deepEqual(groups, ["炼气", "筑基", "结丹", "元婴", "化神", "炼虚", "合体", "大乘"]);
  assert.ok(frontend.REALMS.length >= 40);

  const realmByName = new Map(frontend.REALMS.map((item) => [item.name, item]));
  assert.equal(realmByName.get("炼气十三层").minQi, 120000);
  assert.equal(realmByName.get("筑基圆满").minQi, 400000);
  assert.equal(realmByName.get("结丹圆满").minQi, 1000000);
  assert.equal(realmByName.get("元婴圆满").minQi, 2000000);
  assert.equal(realmByName.get("大乘圆满").minQi, 8000000);
  assert.ok(Math.ceil(frontend.REALMS.at(-1).minQi / 7000) <= 1200);
});

test("realm page uses segmented panels and grouped realm tabs to avoid an overlong page", () => {
  const wxml = fs.readFileSync(
    path.join(__dirname, "..", "miniprogram", "pages", "realm", "realm.wxml"),
    "utf8",
  );
  const wxss = fs.readFileSync(
    path.join(__dirname, "..", "miniprogram", "pages", "realm", "realm.wxss"),
    "utf8",
  );

  assert.match(wxml, /panel-tabs/);
  assert.match(wxml, /showRealmPanel/);
  assert.match(wxml, /showTechniquePanel/);
  assert.match(wxml, /showTitlesPanel/);
  assert.doesNotMatch(wxml, /activePanel ===/);
  assert.match(wxml, /realmGroups/);
  assert.match(wxml, /activeRealmItems/);
  assert.match(wxml, /titleWallHeader\.totalCount/);
  assert.doesNotMatch(wxml, /titles\.length/);
  assert.match(wxml, /scroll-view[^>]*realm-group-scroll/);
  assert.match(wxml, /scroll-into-view="\{\{realmGroupScrollIntoView\}\}"/);
  assert.match(wxml, /title-wall/);
  assert.match(wxml, /current-title-card/);
  assert.doesNotMatch(wxml, /title-grid/);
  assert.doesNotMatch(wxss, /\.title-grid/);
  assert.doesNotMatch(wxss, /\.title-pill/);

  const panelActive = cssBlock(wxss, ".panel-tab.active");
  const realmGroup = cssBlock(wxss, ".realm-group");
  const realmGroupActive = cssBlock(wxss, ".realm-group.active");
  assert.match(panelActive, /box-shadow:\s*inset 0 -4rpx 0/);
  assert.doesNotMatch(panelActive, /background:\s*#1ba784/);
  assert.doesNotMatch(wxss, /grid-template-columns:\s*repeat\(4/);
  assert.match(realmGroup, /display:\s*inline-flex/);
  assert.match(realmGroup, /min-width:\s*128rpx/);
  assert.match(realmGroup, /flex-shrink:\s*0/);
  assert.match(realmGroupActive, /box-shadow:\s*inset 0 -4rpx 0/);
  assert.doesNotMatch(realmGroupActive, /background:\s*#17352f/);
});

test("home realm and logs pages expose technique theme and small-cycle UI at the right depth", () => {
  const indexWxml = fs.readFileSync(
    path.join(__dirname, "..", "miniprogram", "pages", "index", "index.wxml"),
    "utf8",
  );
  const realmWxml = fs.readFileSync(
    path.join(__dirname, "..", "miniprogram", "pages", "realm", "realm.wxml"),
    "utf8",
  );
  const logsWxml = fs.readFileSync(
    path.join(__dirname, "..", "miniprogram", "pages", "logs", "logs.wxml"),
    "utf8",
  );

  assert.match(indexWxml, /techniqueTheme/);
  assert.doesNotMatch(indexWxml, /smallCycleProgressText/);
  assert.match(realmWxml, /currentTechnique\.theme/);
  assert.match(realmWxml, /smallCycleProgressText/);
  assert.match(realmWxml, /item\.direction/);
  assert.match(logsWxml, /hasSmallCycleRewardQi/);
});
