# Technique Retention Optimization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 7-day technique themes, rare technique directions, and a one-time 49-day small-cycle reward while preserving the product as a walking habit mini program.

**Architecture:** Keep the existing static catalog pattern and update the three catalog copies used by frontend, profile cloud function, and cultivation settlement cloud function. Put all settlement behavior in `cloudfunctions/cultivateToday/cultivationLogic.js`, then expose display fields through `getProfile` / `cultivateToday` responses and render them on Home, Realm, and Logs.

**Tech Stack:** WeChat Mini Program WXML/WXSS/JS, CloudBase cloud functions, Node.js built-in `node:test`.

---

## Files

- Modify: `cloudfunctions/cultivateToday/cultivationLogic.js`
  - Add `theme` to normal techniques.
  - Add `direction` to rare techniques.
  - Add small-cycle constants and settlement fields.
  - Add `small_cycle_first` title.
- Modify: `cloudfunctions/getProfile/index.js`
  - Mirror catalog fields and title.
  - Return current technique theme and small-cycle progress.
- Modify: `cloudfunctions/cultivateToday/index.js`
  - Persist user small-cycle state and daily/log small-cycle reward fields.
- Modify: `cloudfunctions/getRecentLogs/index.js`
  - Return small-cycle reward fields for record display.
- Modify: `miniprogram/utils/cultivation.js`
  - Mirror catalog fields and title for frontend rendering.
- Modify: `miniprogram/pages/index/index.js`
  - Show technique theme and small-cycle progress.
- Modify: `miniprogram/pages/index/index.wxml`
  - Render the extra technique row compactly.
- Modify: `miniprogram/pages/index/index.wxss`
  - Style the extra technique row without pushing buttons too far down.
- Modify: `miniprogram/pages/realm/realm.js`
  - Show technique theme, next technique, small-cycle progress, and rare directions.
- Modify: `miniprogram/pages/realm/realm.wxml`
  - Render the extra fields.
- Modify: `miniprogram/pages/realm/realm.wxss`
  - Keep the technique panel readable on small phones.
- Modify: `miniprogram/pages/logs/logs.js`
  - Add small-cycle reward display flags.
- Modify: `miniprogram/pages/logs/logs.wxml`
  - Display `小周天 +3000` when present.
- Modify: `docs/maintenance-log.md`
  - Record the implementation and verification.
- Test: `tests/cultivationLogic.test.js`
  - Red tests for one-time 49-day reward and title unlock.
- Test: `tests/catalogConsistency.test.js`
  - Red tests for catalog fields and page rendering.

## Tasks

### Task 1: Add failing settlement and catalog tests

- [ ] Add tests to `tests/cultivationLogic.test.js`:

```js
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
```

- [ ] Add same-day idempotency test to `tests/cultivationLogic.test.js`:

```js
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
```

- [ ] Add catalog/display tests to `tests/catalogConsistency.test.js`:

```js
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
```

```js
test("home realm and logs pages expose small-cycle and technique theme UI", () => {
  const indexWxml = fs.readFileSync(path.join(__dirname, "..", "miniprogram", "pages", "index", "index.wxml"), "utf8");
  const realmWxml = fs.readFileSync(path.join(__dirname, "..", "miniprogram", "pages", "realm", "realm.wxml"), "utf8");
  const logsWxml = fs.readFileSync(path.join(__dirname, "..", "miniprogram", "pages", "logs", "logs.wxml"), "utf8");

  assert.match(indexWxml, /techniqueTheme/);
  assert.match(indexWxml, /smallCycleProgressText/);
  assert.match(realmWxml, /currentTechnique\.theme/);
  assert.match(realmWxml, /smallCycleProgressText/);
  assert.match(realmWxml, /item\.direction/);
  assert.match(logsWxml, /hasSmallCycleRewardQi/);
});
```

- [ ] Run `node --test .\tests\cultivationLogic.test.js .\tests\catalogConsistency.test.js` and verify the new tests fail because fields and small-cycle logic do not exist yet.

### Task 2: Implement settlement fields and persistence

- [ ] In `cloudfunctions/cultivateToday/cultivationLogic.js`, add catalog fields and constants:

```js
const SMALL_CYCLE_TECHNIQUE_COUNT = 7;
const SMALL_CYCLE_REWARD_QI = 3000;
```

- [ ] Extend user normalization defaults with:

```js
smallCycleCount: 0
```

- [ ] Add one-time small-cycle reward when a normal technique completes and `techniqueCycleCount` reaches a new multiple of 7:

```js
const smallCycleCompleted = completed && techniqueCycleCount > user.smallCycleCount * SMALL_CYCLE_TECHNIQUE_COUNT && techniqueCycleCount % SMALL_CYCLE_TECHNIQUE_COUNT === 0;
const smallCycleRewardQi = smallCycleCompleted ? SMALL_CYCLE_REWARD_QI : 0;
const smallCycleCount = smallCycleCompleted ? Math.floor(techniqueCycleCount / SMALL_CYCLE_TECHNIQUE_COUNT) : user.smallCycleCount;
```

- [ ] Include `smallCycleRewardQi` in `deltaQi`, daily record, log return object, and next user.
- [ ] In `cloudfunctions/cultivateToday/index.js`, persist `smallCycleCount` on users, `smallCycleRewardQi` on daily records, and log `smallCycleRewardQi`.
- [ ] In `cloudfunctions/getRecentLogs/index.js`, return `smallCycleRewardQi`.
- [ ] Run the two cultivation tests and verify they pass.

### Task 3: Mirror catalogs and profile payload

- [ ] Add the same normal technique `theme`, rare technique `direction`, and `small_cycle_first` title to:

```text
miniprogram/utils/cultivation.js
cloudfunctions/getProfile/index.js
cloudfunctions/cultivateToday/cultivationLogic.js
```

- [ ] In profile builders, return:

```js
currentTechnique: {
  id,
  name,
  theme,
  day,
  completed,
}
smallCycleCount
smallCycleProgress
smallCycleProgressText
nextNormalTechnique
```

- [ ] Run `node --test .\tests\catalogConsistency.test.js` and verify catalog tests pass.

### Task 4: Render frontend fields compactly

- [ ] Home:
  - Show `techniqueTheme`.
  - Show `smallCycleProgressText`.
  - Keep both on a compact metadata row.
- [ ] Realm:
  - Show current technique theme.
  - Show small-cycle progress and next technique name.
  - Show rare technique direction below bonus percent.
- [ ] Logs:
  - Show `小周天 +3000` when `smallCycleRewardQi > 0`.
- [ ] Run page static tests and full tests.

### Task 5: Documentation and full verification

- [ ] Append implementation details to `docs/maintenance-log.md`.
- [ ] Run:

```powershell
node --test .\tests\*.test.js
Get-ChildItem -Recurse -Filter *.js | ForEach-Object { node --check $_.FullName }
Get-ChildItem -Recurse -Filter *.json | ForEach-Object { node -e "JSON.parse(require('fs').readFileSync(process.argv[1], 'utf8'))" $_.FullName }
```

- [ ] Report which cloud functions need upload:
  - `cultivateToday`
  - `getProfile`
  - `getRecentLogs`
