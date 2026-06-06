const test = require("node:test");
const assert = require("node:assert/strict");

const logic = require("../cloudfunctions/cultivateToday/cultivationLogic");

test("calcQi keeps the existing diminishing formula and 20000-step cap", () => {
  assert.equal(logic.calcQi(0), 0);
  assert.equal(logic.calcQi(6000), 6000);
  assert.equal(logic.calcQi(8231), 7115);
  assert.equal(logic.calcQi(12000), 9000);
  assert.equal(logic.calcQi(20000), 10600);
  assert.equal(logic.calcQi(25000), 10600);
});

test("first cultivation starts the first normal technique and unlocks the first title", () => {
  const result = logic.settleCultivation({
    user: logic.createDefaultUser(),
    existingRecord: null,
    rawSteps: 3676,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
  });

  assert.equal(result.deltaQi, 3676);
  assert.equal(result.todayRecord.normalTechniqueId, "buxu_yinqi");
  assert.equal(result.todayRecord.normalTechniqueDay, 1);
  assert.equal(result.todayRecord.normalTechniqueCompleted, false);
  assert.ok(result.titleUnlockedIds.includes("first_cultivation"));
  assert.equal(result.nextUser.activeTitleId, "realm_lianqi_new");
});

test("early habit titles unlock during the first month", () => {
  const result = logic.settleCultivation({
    user: {
      ...logic.createDefaultUser(),
      lastActiveDate: "2026-05-19",
      streakDays: 2,
      maxStreakDays: 2,
      currentNormalTechniqueId: "buxu_yinqi",
      normalTechniqueDay: 2,
    },
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_early_title",
    disableEncounter: true,
  });

  assert.ok(result.titleUnlockedIds.includes("three_day_steps"));
});

test("newly unlocked title becomes active automatically on a new daily record", () => {
  const result = logic.settleCultivation({
    user: {
      ...logic.createDefaultUser(),
      lastActiveDate: "2026-05-19",
      streakDays: 2,
      maxStreakDays: 2,
      currentNormalTechniqueId: "buxu_yinqi",
      normalTechniqueDay: 2,
      unlockedTitleIds: ["first_cultivation"],
      activeTitleId: "first_cultivation",
    },
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_auto_equip_new_title",
    disableEncounter: true,
  });

  assert.ok(result.titleUnlockedIds.includes("three_day_steps"));
  assert.equal(result.nextUser.activeTitleId, "three_day_steps");
});

test("newly unlocked title becomes active automatically on same-day step updates", () => {
  const result = logic.settleCultivation({
    user: {
      ...logic.createDefaultUser(),
      lastActiveDate: "2026-05-20",
      totalQi: 9000,
      streakDays: 1,
      maxStreakDays: 1,
      cumulativeValidSteps: 9000,
      currentNormalTechniqueId: "buxu_yinqi",
      normalTechniqueDay: 1,
      unlockedTitleIds: ["first_cultivation"],
      activeTitleId: "first_cultivation",
    },
    existingRecord: {
      date: "2026-05-20",
      rawSteps: 9000,
      validSteps: 9000,
      baseQi: logic.calcQi(9000),
      qiGained: logic.calcQi(9000),
      normalTechniqueId: "buxu_yinqi",
      normalTechniqueName: "步虚引气诀",
      normalTechniqueDay: 1,
      normalTechniqueCompleted: false,
      titleUnlockedIds: ["first_cultivation"],
    },
    rawSteps: 10000,
    today: "2026-05-20",
    seed: "openid_auto_equip_same_day_title",
    disableEncounter: true,
  });

  assert.ok(result.titleUnlockedIds.includes("steps_10k"));
  assert.equal(result.titleUnlockedIds.includes("realm_lianqi_done"), true);
  assert.equal(result.nextUser.activeTitleId, "realm_lianqi_done");
});

test("same-day sync only settles additional step delta and does not advance technique day", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-20",
    totalQi: 1000,
    streakDays: 1,
    maxStreakDays: 1,
    currentNormalTechniqueId: "buxu_yinqi",
    normalTechniqueDay: 1,
    unlockedTitleIds: ["first_cultivation"],
    activeTitleId: "first_cultivation",
  };
  const existingRecord = {
    date: "2026-05-20",
    rawSteps: 1000,
    validSteps: 1000,
    qiGained: 1000,
    baseQi: 1000,
    normalTechniqueId: "buxu_yinqi",
    normalTechniqueDay: 1,
    normalTechniqueCompleted: false,
    encounterCheckedSteps: 1000,
  };

  const result = logic.settleCultivation({
    user,
    existingRecord,
    rawSteps: 4000,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
  });

  assert.equal(result.deltaQi, 3000);
  assert.equal(result.nextUser.normalTechniqueDay, 1);
  assert.equal(result.todayRecord.normalTechniqueDay, 1);
});

test("legacy users without technique fields continue technique day from streak", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-19",
    totalQi: 1000,
    streakDays: 1,
    maxStreakDays: 1,
    currentNormalTechniqueId: undefined,
    normalTechniqueDay: undefined,
  };

  const result = logic.settleCultivation({
    user,
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
    disableEncounter: true,
  });

  assert.equal(result.nextUser.streakDays, 2);
  assert.equal(result.nextUser.normalTechniqueDay, 2);
  assert.equal(result.todayRecord.normalTechniqueDay, 2);
});

test("same-day sync repairs an inconsistent technique day on existing records", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-20",
    totalQi: 1000,
    streakDays: 2,
    maxStreakDays: 2,
    currentNormalTechniqueId: "buxu_yinqi",
    normalTechniqueDay: 1,
  };
  const existingRecord = {
    date: "2026-05-20",
    rawSteps: 1000,
    validSteps: 1000,
    qiGained: 1000,
    baseQi: 1000,
    normalTechniqueId: "buxu_yinqi",
    normalTechniqueName: logic.getTechnique("buxu_yinqi").name,
    normalTechniqueDay: 1,
    normalTechniqueCompleted: false,
    encounterCheckedSteps: 1000,
  };

  const result = logic.settleCultivation({
    user,
    existingRecord,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
    disableEncounter: true,
  });

  assert.equal(result.nextUser.streakDays, 2);
  assert.equal(result.nextUser.normalTechniqueDay, 2);
  assert.equal(result.todayRecord.normalTechniqueDay, 2);
});

test("same-day sync does not let a stale completed record override current technique cycle", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-20",
    totalQi: 8000,
    streakDays: 8,
    maxStreakDays: 8,
    currentNormalTechniqueId: "morning_tuna",
    normalTechniqueDay: 1,
    completedNormalTechniqueIds: ["buxu_yinqi"],
    techniqueCycleCount: 1,
  };
  const existingRecord = {
    date: "2026-05-20",
    rawSteps: 1000,
    validSteps: 1000,
    qiGained: 1000,
    baseQi: 1000,
    normalTechniqueId: "buxu_yinqi",
    normalTechniqueName: logic.getTechnique("buxu_yinqi").name,
    normalTechniqueDay: 7,
    normalTechniqueCompleted: true,
    encounterCheckedSteps: 1000,
  };

  const result = logic.settleCultivation({
    user,
    existingRecord,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
    disableEncounter: true,
  });

  assert.equal(result.todayRecord.normalTechniqueId, "morning_tuna");
  assert.equal(result.todayRecord.normalTechniqueDay, 1);
  assert.equal(result.todayRecord.normalTechniqueCompleted, false);
});

test("seventh consecutive day completes a normal technique and grants the first-cycle reward", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-19",
    totalQi: 6000,
    streakDays: 6,
    maxStreakDays: 6,
    currentNormalTechniqueId: "buxu_yinqi",
    normalTechniqueDay: 6,
    unlockedTitleIds: ["first_cultivation"],
    activeTitleId: "first_cultivation",
  };

  const result = logic.settleCultivation({
    user,
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
  });

  assert.equal(result.todayRecord.normalTechniqueCompleted, true);
  assert.equal(result.todayRecord.normalTechniqueRewardQi, 500);
  assert.equal(result.deltaQi, 1500);
  assert.equal(result.nextUser.techniqueCycleCount, 1);
  assert.deepEqual(result.nextUser.completedNormalTechniqueIds, ["buxu_yinqi"]);
  assert.ok(result.titleUnlockedIds.includes("seven_day_mark"));
  assert.ok(result.titleUnlockedIds.includes("technique_first_complete"));
});

test("normal technique completion reward grows by cycle and caps after habit formation", () => {
  const baseUser = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-19",
    streakDays: 6,
    maxStreakDays: 6,
    normalTechniqueDay: 6,
  };

  for (const [completedCount, expectedReward] of [[0, 500], [1, 800], [3, 800], [4, 1200], [8, 1500]]) {
    const completedNormalTechniqueIds = logic.NORMAL_TECHNIQUES
      .slice(0, Math.min(completedCount, logic.NORMAL_TECHNIQUES.length))
      .map((item) => item.id);
    const currentTechnique = logic.NORMAL_TECHNIQUES[completedCount % logic.NORMAL_TECHNIQUES.length];
    const result = logic.settleCultivation({
      user: {
        ...baseUser,
        currentNormalTechniqueId: currentTechnique.id,
        completedNormalTechniqueIds,
        techniqueCycleCount: completedCount,
      },
      existingRecord: null,
      rawSteps: 1000,
      today: "2026-05-20",
      seed: `openid_reward_${completedCount}`,
      disableEncounter: true,
    });

    assert.equal(result.todayRecord.normalTechniqueRewardQi, expectedReward);
  }
});

test("seventh completed normal technique grants one-time small-cycle reward and title", () => {
  const completedNormalTechniqueIds = logic.NORMAL_TECHNIQUES.slice(0, 6).map((item) => item.id);
  const current = logic.NORMAL_TECHNIQUES[6];
  const result = logic.settleCultivation({
    user: {
      ...logic.createDefaultUser(),
      lastActiveDate: "2026-05-19",
      totalQi: 42000,
      streakDays: 48,
      maxStreakDays: 48,
      currentNormalTechniqueId: current.id,
      normalTechniqueDay: 6,
      completedNormalTechniqueIds,
      techniqueCycleCount: 6,
      smallCycleCount: 0,
      unlockedTitleIds: ["first_cultivation"],
      activeTitleId: "first_cultivation",
    },
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_small_cycle",
    disableEncounter: true,
  });

  assert.equal(result.todayRecord.normalTechniqueCompleted, true);
  assert.equal(result.todayRecord.normalTechniqueRewardQi, 1200);
  assert.equal(result.todayRecord.smallCycleRewardQi, 3000);
  assert.equal(result.deltaQi, 5200);
  assert.equal(result.nextUser.smallCycleCount, 1);
  assert.ok(result.titleUnlockedIds.includes("small_cycle_first"));
});

test("same-day sync never repeats the small-cycle reward", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-20",
    totalQi: 47200,
    streakDays: 49,
    maxStreakDays: 49,
    currentNormalTechniqueId: "guiyuan_zhoutian",
    normalTechniqueDay: 7,
    completedNormalTechniqueIds: logic.NORMAL_TECHNIQUES.slice(0, 7).map((item) => item.id),
    techniqueCycleCount: 7,
    smallCycleCount: 1,
    unlockedTitleIds: ["first_cultivation", "small_cycle_first"],
    activeTitleId: "first_cultivation",
  };
  const existingRecord = {
    date: "2026-05-20",
    rawSteps: 1000,
    validSteps: 1000,
    baseQi: 1000,
    qiGained: 5200,
    normalTechniqueRewardQi: 1200,
    smallCycleRewardQi: 3000,
    normalTechniqueId: "guiyuan_zhoutian",
    normalTechniqueDay: 7,
    normalTechniqueCompleted: true,
    encounterCheckedSteps: 1000,
  };
  const result = logic.settleCultivation({
    user,
    existingRecord,
    rawSteps: 2000,
    today: "2026-05-20",
    seed: "openid_small_cycle",
    disableEncounter: true,
  });

  assert.equal(result.todayRecord.smallCycleRewardQi, 3000);
  assert.equal(result.smallCycleRewardQi, 0);
  assert.equal(result.deltaQi, 1000);
  assert.equal(result.nextUser.smallCycleCount, 1);
});

test("eighth consecutive day starts the next normal technique", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-19",
    totalQi: 7300,
    streakDays: 7,
    maxStreakDays: 7,
    currentNormalTechniqueId: "buxu_yinqi",
    normalTechniqueDay: 7,
    completedNormalTechniqueIds: ["buxu_yinqi"],
    techniqueCycleCount: 1,
  };

  const result = logic.settleCultivation({
    user,
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
  });

  assert.equal(result.todayRecord.normalTechniqueId, "morning_tuna");
  assert.equal(result.todayRecord.normalTechniqueDay, 1);
  assert.equal(result.nextUser.currentNormalTechniqueId, "morning_tuna");
});

test("rare technique bonus applies only to the new base qi and is capped daily", () => {
  const user = {
    ...logic.createDefaultUser(),
    activeRareTechniqueId: "taishang_qingxu",
    ownedRareTechniqueIds: ["taishang_qingxu"],
  };

  const result = logic.settleCultivation({
    user,
    existingRecord: null,
    rawSteps: 20000,
    today: "2026-05-20",
    seed: "openid_2026-05-20",
    disableEncounter: true,
  });

  assert.equal(result.todayRecord.baseQi, 10600);
  assert.equal(result.todayRecord.rareBonusQi, 800);
  assert.equal(result.deltaQi, 11400);
});

test("five fragments synthesize the first rare technique for early feedback", () => {
  const user = {
    ...logic.createDefaultUser(),
    rareTechniqueFragments: 4,
  };

  const result = logic.applyEncounterReward({
    user,
    reward: { fragments: 1, qi: 0 },
  });

  assert.equal(result.fragmentsAfter, 0);
  assert.equal(result.synthesizedRareTechniqueId, "taiyi_buxu");
  assert.deepEqual(result.nextUser.ownedRareTechniqueIds, ["taiyi_buxu"]);
  assert.equal(result.nextUser.activeRareTechniqueId, "taiyi_buxu");
});

test("later rare techniques still require seven fragments", () => {
  const user = {
    ...logic.createDefaultUser(),
    rareTechniqueFragments: 6,
    ownedRareTechniqueIds: ["taiyi_buxu"],
    activeRareTechniqueId: "taiyi_buxu",
  };

  const result = logic.applyEncounterReward({
    user,
    reward: { fragments: 1, qi: 0 },
  });

  assert.equal(result.fragmentsAfter, 0);
  assert.equal(result.synthesizedRareTechniqueId, "qingwei_yinqi");
  assert.deepEqual(result.nextUser.ownedRareTechniqueIds, ["taiyi_buxu", "qingwei_yinqi"]);
  assert.equal(result.nextUser.activeRareTechniqueId, "taiyi_buxu");
});

const indexWxmlForEncounter = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "miniprogram", "pages", "index", "index.wxml"), "utf8");
const indexWxssForEncounter = require("node:fs").readFileSync(require("node:path").join(__dirname, "..", "miniprogram", "pages", "index", "index.wxss"), "utf8");

test("encounter catalog has enough variety and every encounter can award qi", () => {
  assert.ok(logic.ENCOUNTERS.length >= 12);
  for (const encounter of logic.ENCOUNTERS) {
    assert.equal(typeof encounter.id, "string");
    assert.equal(typeof encounter.title, "string");
    assert.equal(typeof encounter.text, "string");
  }
  for (let i = 0; i < 50; i += 1) {
    const qi = logic.calculateEncounterQi(`seed_${i}`);
    assert.ok(qi >= 100 && qi <= 1000, `encounter qi out of range: ${qi}`);
  }
});

test("encounter choice attaches deterministic qi reward between 100 and 1000", () => {
  let selected = null;
  let selectedSeed = "";
  for (let i = 0; i < 300 && !selected; i += 1) {
    selectedSeed = `encounter_seed_${i}`;
    selected = logic.chooseEncounter(20000, selectedSeed);
  }

  assert.ok(selected, "expected at least one deterministic seed to trigger an encounter");
  assert.ok(selected.qi >= 100 && selected.qi <= 1000);
  assert.deepEqual(logic.chooseEncounter(20000, selectedSeed), selected);
});

test("home encounter card stays compact so action buttons remain reachable", () => {
  assert.match(indexWxmlForEncounter, /encounter-summary/);
  assert.doesNotMatch(indexWxmlForEncounter, /encounter-text/);
  assert.match(indexWxmlForEncounter, /奇遇 \+\{\{encounterQi\}\} 灵气/);
  assert.match(indexWxssForEncounter, /\.encounter-card\s*{[\s\S]*padding:\s*18rpx 20rpx/);
  assert.match(indexWxssForEncounter, /\.encounter-summary\s*{/);
});

const titleIds = new Set(logic.TITLES.map((item) => item.id));

test("title catalog has enough long-term room without removing legacy title ids", () => {
  assert.ok(logic.TITLES.length >= 40);
  for (const id of [
    "first_cultivation",
    "three_day_steps",
    "seven_day_mark",
    "encounter_first",
    "fragment_fate",
    "technique_first_complete",
  ]) {
    assert.ok(titleIds.has(id), `${id} should remain available for existing users`);
  }
});

test("early title pacing avoids five unlocks in the first three days", () => {
  const user = {
    ...logic.createDefaultUser(),
    lastActiveDate: "2026-05-22",
    streakDays: 2,
    maxStreakDays: 2,
    totalQi: 3000,
    currentNormalTechniqueId: "buxu_yinqi",
    normalTechniqueDay: 2,
    rareTechniqueFragments: 0,
    unlockedTitleIds: ["first_cultivation", "encounter_first"],
    activeTitleId: "first_cultivation",
  };

  const result = logic.settleCultivation({
    user,
    existingRecord: null,
    rawSteps: 2500,
    today: "2026-05-23",
    seed: "third_day_with_possible_titles",
    disableEncounter: true,
  });

  assert.ok(result.titleUnlockedIds.length <= 2, `too many early title unlocks: ${result.titleUnlockedIds.join(",")}`);
});

test("fragment title waits for at least three accumulated fragments", () => {
  const user = {
    ...logic.createDefaultUser(),
    totalFragmentsGained: 1,
  };

  const oneMore = logic.settleCultivation({
    user,
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-23",
    seed: "fragment_title_one_more",
    forcedEncounter: { id: "forced_page", title: "残页", text: "残页", fragments: 1, qi: 100 },
  });
  assert.equal(oneMore.titleUnlockedIds.includes("fragment_fate"), false);

  const twoMore = logic.settleCultivation({
    user: { ...user, totalFragmentsGained: 2 },
    existingRecord: null,
    rawSteps: 1000,
    today: "2026-05-24",
    seed: "fragment_title_two_more",
    forcedEncounter: { id: "forced_page", title: "残页", text: "残页", fragments: 1, qi: 100 },
  });
  assert.equal(twoMore.titleUnlockedIds.includes("fragment_fate"), true);
});
