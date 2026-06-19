const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

test("weekly leaderboard logic uses China-week ids and stable anonymous aliases", () => {
  const logic = require("../cloudfunctions/getWeeklyLeaderboard/leaderboardLogic");

  assert.equal(logic.getChinaWeekId(Date.UTC(2026, 5, 15, 0, 0, 0)), "2026-W25");
  assert.equal(logic.getChinaWeekId(Date.UTC(2026, 5, 21, 15, 59, 59)), "2026-W25");
  assert.equal(logic.getChinaWeekId(Date.UTC(2026, 5, 21, 16, 0, 0)), "2026-W26");

  const alias = logic.buildAnonymousAlias("openid_a");
  assert.equal(alias, logic.buildAnonymousAlias("openid_a"));
  assert.notEqual(alias, logic.buildAnonymousAlias("openid_b"));
  assert.doesNotMatch(alias, /openid/i);
});

test("weekly leaderboard formatter ranks by weekly qi and never exposes openid", () => {
  const logic = require("../cloudfunctions/getWeeklyLeaderboard/leaderboardLogic");
  const rows = [
    { openid: "a", alias: "青竹道友", currentRealm: "炼气二层", activeTitleName: "七日初证", weeklyQi: 300, weeklyValidSteps: 3000 },
    { openid: "me", alias: "松风道友", currentRealm: "炼气三层", activeTitleName: "二七不辍", weeklyQi: 200, weeklyValidSteps: 2000 },
    { openid: "b", alias: "云岫道友", currentRealm: "炼气一层", activeTitleName: "初入山门", weeklyQi: 100, weeklyValidSteps: 1000 },
  ];

  const result = logic.formatLeaderboard(rows, "me", 2);

  assert.equal(result.top.length, 2);
  assert.deepEqual(result.top.map((item) => item.rank), [1, 2]);
  assert.equal(result.me.rank, 2);
  assert.equal(result.me.alias, "松风道友");
  assert.equal(JSON.stringify(result).includes("openid"), false);
  assert.equal(JSON.stringify(result).includes("\"openid_a\""), false);
  assert.equal(JSON.stringify(result).includes("\"openid_b\""), false);
});

test("weekly leaderboard formatter returns rank 0 when current user has no row", () => {
  const logic = require("../cloudfunctions/getWeeklyLeaderboard/leaderboardLogic");
  const result = logic.formatLeaderboard([
    { openid: "a", alias: "青竹道友", weeklyQi: 300, weeklyValidSteps: 3000 },
  ], "missing", 20);

  assert.equal(result.me.rank, 0);
  assert.equal(result.me.alias, "");
});

test("weekly leaderboard formatter can show my rank outside the top list", () => {
  const logic = require("../cloudfunctions/getWeeklyLeaderboard/leaderboardLogic");
  const result = logic.formatLeaderboard(
    [{ openid: "a", alias: "青竹道友", weeklyQi: 300, weeklyValidSteps: 3000 }],
    "me",
    20,
    Date.UTC(2026, 5, 19, 0, 0, 0),
    { openid: "me", alias: "松风道友", currentRealm: "炼气三层", activeTitleName: "二七不辍", weeklyQi: 80, weeklyValidSteps: 800 },
    12
  );

  assert.equal(result.top.length, 1);
  assert.equal(result.me.rank, 12);
  assert.equal(result.me.alias, "松风道友");
  assert.equal(JSON.stringify(result).includes("openid"), false);
});

test("weekly leaderboard can aggregate current-week daily records directly", () => {
  const logic = require("../cloudfunctions/getWeeklyLeaderboard/leaderboardLogic");
  const rows = logic.buildRowsFromDailyRecords([
    { openid: "a", date: "2026-06-15", qiGained: 100, validSteps: 1000, realm: "炼气一层" },
    { openid: "a", date: "2026-06-16", qiGained: 200, validSteps: 2000, realm: "炼气二层" },
    { openid: "b", date: "2026-06-16", qiGained: 500, validSteps: 5000, realm: "炼气三层" },
  ], {
    a: { alias: "青竹道友", activeTitleName: "七日初证" },
  });

  assert.deepEqual(rows.map((item) => item.openid), ["b", "a"]);
  assert.equal(rows[0].weeklyQi, 500);
  assert.equal(rows[0].weeklyValidSteps, 5000);
  assert.equal(rows[0].currentRealm, "炼气三层");
  assert.equal(rows[1].weeklyQi, 300);
  assert.equal(rows[1].weeklyValidSteps, 3000);
  assert.equal(rows[1].currentRealm, "炼气二层");
  assert.equal(rows[1].alias, "青竹道友");
  assert.equal(rows[1].activeTitleName, "七日初证");
});

test("getWeeklyLeaderboard reads daily_steps for a current real-time board", () => {
  const source = read("cloudfunctions", "getWeeklyLeaderboard", "index.js");

  assert.match(source, /collection\("daily_steps"\)/);
  assert.match(source, /buildRowsFromDailyRecords/);
  assert.match(source, /getChinaWeekDateRange/);
});

test("cultivateToday updates weekly rankings without blocking cultivation success", () => {
  const source = read("cloudfunctions", "cultivateToday", "index.js");

  assert.match(source, /weekly_rankings/);
  assert.match(source, /updateWeeklyRankingSafely/);
  assert.match(source, /catch[\s\S]*console\.warn\("weekly ranking update failed"/);
  assert.match(source, /deltaQi:\s*settlement\.deltaQi/);
});

test("realm page exposes weekly leaderboard tab and safe copy", () => {
  const js = read("miniprogram", "pages", "realm", "realm.js");
  const wxml = read("miniprogram", "pages", "realm", "realm.wxml");
  const wxss = read("miniprogram", "pages", "realm", "realm.wxss");
  const text = [js, wxml, wxss].join("\n");

  assert.match(js, /id:\s*"leaderboard",\s*text:\s*"天机榜"/);
  assert.match(js, /name:\s*"getWeeklyLeaderboard"/);
  assert.match(js, /data:\s*\{\s*limit:\s*10\s*\}/);
  assert.doesNotMatch(js, /limit:\s*20/);
  assert.match(js, /function formatLeaderboardRank\(rank\)/);
  assert.match(js, /rankDisplay:\s*formatLeaderboardRank\(item\.rank\)/);
  assert.match(js, /rankText:\s*rank > 0 \? formatLeaderboardRank\(rank\) : "还需勤加修炼"/);
  assert.match(js, /aliasText:\s*me\.alias \? `道号：\$\{me\.alias\}` : "道号：炼化后显化"/);
  assert.doesNotMatch(js, /第 \$\{Number\(item\.rank\) \|\| 0\} 位/);
  assert.doesNotMatch(js, /第 \$\{rank\} 位/);
  assert.doesNotMatch(js, /本周第 \$\{rank\} 名/);
  assert.doesNotMatch(js, /activeTitleName:\s*item\.activeTitleName/);
  assert.doesNotMatch(js, /activeTitleName:\s*me\.activeTitleName/);
  assert.match(wxml, /我的榜位/);
  assert.match(wxml, /leaderboardMe\.aliasText/);
  assert.match(wxml, /本周天机榜/);
  assert.match(wxml, /本周炼化后显榜/);
  assert.match(wxml, /\{\{item\.rankDisplay\}\}/);
  assert.match(wxml, /wx:if="\{\{item\.showMineMark\}\}"/);
  assert.doesNotMatch(wxml, /Top 10/);
  assert.doesNotMatch(wxml, /同修排行/);
  assert.doesNotMatch(wxml, /我的名次/);
  assert.doesNotMatch(wxml, /本周炼化后入榜/);
  assert.match(wxml, /本周灵气/);
  assert.doesNotMatch(wxml, /按本周灵气排序/);
  assert.doesNotMatch(wxml, /当前称号/);
  assert.match(wxss, /\.leaderboard-row\.mine/);
  assert.match(wxss, /\.leaderboard-mine-mark/);
  for (const forbidden of ["好友", "真实昵称", "头像", "奖励", "助力", "已转发"]) {
    assert.equal(text.includes(forbidden), false, `leaderboard should not contain ${forbidden}`);
  }
});
