const REALMS = [
  { name: "炼气一层", group: "炼气", minQi: 0 },
  { name: "炼气二层", group: "炼气", minQi: 2000 },
  { name: "炼气三层", group: "炼气", minQi: 5000 },
  { name: "炼气四层", group: "炼气", minQi: 9000 },
  { name: "炼气五层", group: "炼气", minQi: 14000 },
  { name: "炼气六层", group: "炼气", minQi: 20000 },
  { name: "炼气七层", group: "炼气", minQi: 28000 },
  { name: "炼气八层", group: "炼气", minQi: 38000 },
  { name: "炼气九层", group: "炼气", minQi: 50000 },
  { name: "炼气十层", group: "炼气", minQi: 65000 },
  { name: "炼气十一层", group: "炼气", minQi: 82000 },
  { name: "炼气十二层", group: "炼气", minQi: 100000 },
  { name: "炼气十三层", group: "炼气", minQi: 120000 },
  { name: "筑基初期", group: "筑基", minQi: 150000 },
  { name: "筑基中期", group: "筑基", minQi: 220000 },
  { name: "筑基后期", group: "筑基", minQi: 300000 },
  { name: "筑基圆满", group: "筑基", minQi: 400000 },
  { name: "结丹初期", group: "结丹", minQi: 520000 },
  { name: "结丹中期", group: "结丹", minQi: 680000 },
  { name: "结丹后期", group: "结丹", minQi: 840000 },
  { name: "结丹圆满", group: "结丹", minQi: 1000000 },
  { name: "元婴初期", group: "元婴", minQi: 1200000 },
  { name: "元婴中期", group: "元婴", minQi: 1450000 },
  { name: "元婴后期", group: "元婴", minQi: 1720000 },
  { name: "元婴圆满", group: "元婴", minQi: 2000000 },
  { name: "化神初期", group: "化神", minQi: 2300000 },
  { name: "化神中期", group: "化神", minQi: 2650000 },
  { name: "化神后期", group: "化神", minQi: 3050000 },
  { name: "化神圆满", group: "化神", minQi: 3500000 },
  { name: "炼虚初期", group: "炼虚", minQi: 3850000 },
  { name: "炼虚中期", group: "炼虚", minQi: 4200000 },
  { name: "炼虚后期", group: "炼虚", minQi: 4600000 },
  { name: "炼虚圆满", group: "炼虚", minQi: 5000000 },
  { name: "合体初期", group: "合体", minQi: 5350000 },
  { name: "合体中期", group: "合体", minQi: 5700000 },
  { name: "合体后期", group: "合体", minQi: 6100000 },
  { name: "合体圆满", group: "合体", minQi: 6500000 },
  { name: "大乘初期", group: "大乘", minQi: 6850000 },
  { name: "大乘中期", group: "大乘", minQi: 7200000 },
  { name: "大乘后期", group: "大乘", minQi: 7600000 },
  { name: "大乘圆满", group: "大乘", minQi: 8000000 },
];

const NORMAL_TECHNIQUES = [
  { id: "buxu_yinqi", name: "步虚引气诀", theme: "每日归来，步息不断" },
  { id: "morning_tuna", name: "清晨吐纳诀", theme: "连续修行，心息渐稳" },
  { id: "songfeng_naxi", name: "松风纳息诀", theme: "行中多见，奇遇入册" },
  { id: "shijing_xingqi", name: "石径行气诀", theme: "本轮累计行走见长" },
  { id: "yunying_tiaoxi", name: "云影调息诀", theme: "云影随身，步履轻定" },
  { id: "yulu_yangyuan", name: "玉露养元诀", theme: "早晚归来，养成定数" },
  { id: "guiyuan_zhoutian", name: "归元小周天", theme: "七法相续，小周天将成" },
  { id: "tingfeng_ningshen", name: "听风凝神诀", theme: "不求疾行，只求不断" },
  { id: "mingdeng_shouxin", name: "明灯守心诀", theme: "守住今日，明日可续" },
  { id: "qingzhu_yangqi", name: "青竹养气诀", theme: "步步养气，清稳自持" },
  { id: "shanmen_dingbu", name: "山门定步诀", theme: "定步归山，日日有痕" },
  { id: "xuanwei_daoyin", name: "玄微导引诀", theme: "长路导引，息随步转" },
];

const RARE_TECHNIQUES = [
  { id: "taiyi_buxu", name: "太乙步虚经", bonusRate: 0.03, direction: "入门参悟" },
  { id: "qingwei_yinqi", name: "青微引气篇", bonusRate: 0.04, direction: "稳定炼化" },
  { id: "zifu_naxi", name: "紫府纳息诀", bonusRate: 0.05, direction: "气息沉稳" },
  { id: "yuqing_guiyuan", name: "玉清归元法", bonusRate: 0.06, direction: "七日归元" },
  { id: "xuandu_zhoutian", name: "玄都小周天", bonusRate: 0.07, direction: "长期积累" },
  { id: "yunzhuan_ningzhen", name: "云篆凝真诀", bonusRate: 0.08, direction: "心息凝定" },
  { id: "beidou_lvxing", name: "北斗履星诀", bonusRate: 0.09, direction: "长路行愿" },
  { id: "taishang_qingxu", name: "太上清虚录", bonusRate: 0.1, direction: "清虚圆融" },
];

const TITLES = [
  { id: "first_cultivation", name: "初入山门" },
  { id: "three_day_steps", name: "步履初稳" },
  { id: "seven_day_mark", name: "七日初证" },
  { id: "ten_day_steps", name: "十日守步" },
  { id: "two_cycles", name: "二七不辍" },
  { id: "three_cycles", name: "三七成习" },
  { id: "month_walker", name: "月下行者" },
  { id: "sixty_day_walker", name: "双月行修" },
  { id: "hundred_day_walker", name: "百日不息" },
  { id: "year_seed", name: "岁始行愿" },
  { id: "steps_10k", name: "万步初记" },
  { id: "steps_30k", name: "三万履痕" },
  { id: "steady_steps_50k", name: "千阶不息" },
  { id: "hundred_li", name: "百里行修" },
  { id: "steps_300k", name: "三十万步" },
  { id: "steps_500k", name: "云路半程" },
  { id: "steps_1000k", name: "百万行者" },
  { id: "steps_3000k", name: "长路入心" },
  { id: "steps_5000k", name: "万里有痕" },
  { id: "realm_lianqi_new", name: "炼气新修" },
  { id: "realm_lianqi_done", name: "炼气有成" },
  { id: "realm_lianqi_seven", name: "炼气渐深" },
  { id: "realm_lianqi_full", name: "炼气圆融" },
  { id: "realm_zhuji", name: "筑基行者" },
  { id: "realm_jindan", name: "金丹问道" },
  { id: "realm_yuanying", name: "元婴闻道" },
  { id: "realm_huashen", name: "化神远行" },
  { id: "realm_lianxu", name: "炼虚观云" },
  { id: "realm_heti", name: "合体同尘" },
  { id: "realm_dacheng", name: "大乘临风" },
  { id: "encounter_first", name: "奇遇初逢" },
  { id: "encounter_three", name: "三遇清风" },
  { id: "encounter_seven", name: "七遇有缘" },
  { id: "encounter_fifteen", name: "行中多见" },
  { id: "fragment_fate", name: "残卷有缘" },
  { id: "fragment_ten", name: "十页成章" },
  { id: "rare_first", name: "参悟初成" },
  { id: "rare_three", name: "三经入怀" },
  { id: "rare_all", name: "群经略通" },
  { id: "technique_first_complete", name: "功法初成" },
  { id: "technique_three_complete", name: "三法有据" },
  { id: "technique_seven_complete", name: "七法相续" },
  { id: "small_cycle_first", name: "小周天初转" },
  { id: "technique_all_complete", name: "十二法周" },
];

const ENCOUNTERS = [
  {
    id: "tree_shadow_scroll",
    rarity: "rare",
    title: "树影残卷",
    text: "今日行至树影深处，拾得一页残卷。",
    fragments: 1,
  },
  {
    id: "clear_wind",
    rarity: "common",
    title: "清风入怀",
    text: "清风入怀，心息微定，今日修行更进一步。",
    fragments: 0,
  },
  {
    id: "stone_path",
    rarity: "common",
    title: "石径留痕",
    text: "脚下石径微湿，一步一息，心神渐定。",
    fragments: 0,
  },
  {
    id: "distant_bell",
    rarity: "major",
    title: "远山钟声",
    text: "远山钟声入耳，胸中灵息流转，兼得一页残卷。",
    fragments: 1,
  },
  {
    id: "morning_dew",
    rarity: "common",
    title: "晨露养息",
    text: "晨露未晞，步履清明，气息渐稳。",
    fragments: 0,
  },
  {
    id: "bamboo_shadow",
    rarity: "common",
    title: "竹影听风",
    text: "行过竹影，风声入耳，心念稍定。",
    fragments: 0,
  },
  {
    id: "old_bridge",
    rarity: "common",
    title: "旧桥照水",
    text: "旧桥映水，步声轻落，灵息自生。",
    fragments: 0,
  },
  {
    id: "pine_scent",
    rarity: "common",
    title: "松香入怀",
    text: "松香入怀，胸中浊意渐散。",
    fragments: 0,
  },
  {
    id: "river_mist_page",
    rarity: "rare",
    title: "溪雾残页",
    text: "溪雾散处，隐见残页一角。",
    fragments: 1,
  },
  {
    id: "market_wanderer",
    rarity: "rare",
    title: "市井见闻",
    text: "行至市井，人声如潮，偶得一句旧诀。",
    fragments: 1,
  },
  {
    id: "moonlit_path",
    rarity: "rare",
    title: "月径微光",
    text: "月色落在小径，残卷纹路一闪而过。",
    fragments: 1,
  },
  {
    id: "cloud_gate",
    rarity: "major",
    title: "云门初开",
    text: "远云忽开，心神一振，残卷自袖中显形。",
    fragments: 1,
  },
  {
    id: "quiet_thunder",
    rarity: "major",
    title: "静雷醒息",
    text: "无声惊雷过心湖，气机一时清朗。",
    fragments: 0,
  },
];

const DAILY_RARE_BONUS_CAP = 800;
const NORMAL_TECHNIQUE_REWARD_QI = 500;
const FIRST_RARE_TECHNIQUE_FRAGMENT_TARGET = 5;
const LATER_RARE_TECHNIQUE_FRAGMENT_TARGET = 7;
const SMALL_CYCLE_TECHNIQUE_COUNT = 7;
const SMALL_CYCLE_REWARD_QI = 3000;

function calcQi(steps) {
  const safeSteps = Math.max(Math.min(Number(steps) || 0, 20000), 0);
  const s1 = Math.min(safeSteps, 6000) * 1.0;
  const s2 = Math.max(Math.min(safeSteps, 12000) - 6000, 0) * 0.5;
  const s3 = Math.max(Math.min(safeSteps, 20000) - 12000, 0) * 0.2;
  return Math.floor(s1 + s2 + s3);
}

function getRealm(totalQi) {
  const qi = Math.max(Number(totalQi) || 0, 0);
  let realm = REALMS[0];
  for (let i = 0; i < REALMS.length; i += 1) {
    if (qi >= REALMS[i].minQi) realm = REALMS[i];
  }
  return realm.name;
}

function addDays(dateStr, days) {
  const time = new Date(`${dateStr}T00:00:00+08:00`).getTime();
  return new Date(time + days * 24 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function uniqueList(list) {
  return Array.from(new Set(Array.isArray(list) ? list.filter(Boolean) : []));
}

function inferNormalTechniqueDay(streakDays) {
  const streak = Math.max(Number(streakDays) || 0, 0);
  if (streak <= 0) return 0;
  return ((streak - 1) % 7) + 1;
}

function normalizeTechniqueCycleCount({ user, completedNormalTechniqueIds }) {
  return Math.max(
    Number(user.techniqueCycleCount) || 0,
    completedNormalTechniqueIds.length,
    0,
  );
}

function createDefaultUser() {
  return {
    lastActiveDate: "",
    totalQi: 0,
    currentRealm: getRealm(0),
    streakDays: 0,
    maxStreakDays: 0,
    cumulativeValidSteps: 0,
    currentNormalTechniqueId: NORMAL_TECHNIQUES[0].id,
    normalTechniqueDay: 0,
    completedNormalTechniqueIds: [],
    techniqueCycleCount: 0,
    smallCycleCount: 0,
    rareTechniqueFragments: 0,
    totalFragmentsGained: 0,
    encounterCount: 0,
    ownedRareTechniqueIds: [],
    activeRareTechniqueId: "",
    unlockedTitleIds: [],
    activeTitleId: "",
  };
}

function normalizeUser(user = {}) {
  const defaults = createDefaultUser();
  const streakDays = Math.max(Number(user.streakDays) || 0, 0);
  const completedNormalTechniqueIds = uniqueList(user.completedNormalTechniqueIds);
  const techniqueCycleCount = normalizeTechniqueCycleCount({ user, completedNormalTechniqueIds });
  const inferredTechniqueDay = inferNormalTechniqueDay(streakDays);
  const ownedRareTechniqueIds = uniqueList(user.ownedRareTechniqueIds);
  const activeRareTechniqueId = ownedRareTechniqueIds.includes(user.activeRareTechniqueId)
    ? user.activeRareTechniqueId
    : (ownedRareTechniqueIds[0] || "");
  const unlockedTitleIds = uniqueList(user.unlockedTitleIds);
  const activeTitleId = unlockedTitleIds.includes(user.activeTitleId)
    ? user.activeTitleId
    : (unlockedTitleIds[0] || "");

  return {
    ...defaults,
    ...user,
    totalQi: Math.max(Number(user.totalQi) || 0, 0),
    streakDays,
    maxStreakDays: Math.max(Number(user.maxStreakDays) || 0, 0),
    cumulativeValidSteps: Math.max(Number(user.cumulativeValidSteps) || 0, 0),
    currentNormalTechniqueId: user.currentNormalTechniqueId || NORMAL_TECHNIQUES[techniqueCycleCount % NORMAL_TECHNIQUES.length].id,
    normalTechniqueDay: inferredTechniqueDay,
    techniqueCycleCount,
    rareTechniqueFragments: Math.max(Number(user.rareTechniqueFragments) || 0, 0),
    totalFragmentsGained: Math.max(Number(user.totalFragmentsGained) || 0, 0),
    encounterCount: Math.max(Number(user.encounterCount) || 0, 0),
    completedNormalTechniqueIds,
    ownedRareTechniqueIds,
    activeRareTechniqueId,
    unlockedTitleIds,
    activeTitleId,
    smallCycleCount: Math.max(
      Number(user.smallCycleCount) || 0,
      Math.floor(techniqueCycleCount / SMALL_CYCLE_TECHNIQUE_COUNT),
      0,
    ),
  };
}

function reconcileExistingTechniqueRecord(user, existingRecord = {}) {
  const currentTechnique = getTechnique(user.currentNormalTechniqueId);
  const normalizedDay = Math.max(Number(user.normalTechniqueDay) || 0, 0);
  const recordDay = Math.max(Number(existingRecord.normalTechniqueDay) || 0, 0);
  const normalTechniqueDay = normalizedDay || recordDay;
  const useCurrentTechnique = normalizedDay > 0;

  return {
    normalTechniqueId: useCurrentTechnique ? currentTechnique.id : (existingRecord.normalTechniqueId || currentTechnique.id),
    normalTechniqueName: useCurrentTechnique ? currentTechnique.name : (existingRecord.normalTechniqueName || currentTechnique.name),
    normalTechniqueDay,
    normalTechniqueCompleted: normalTechniqueDay >= 7,
  };
}

function getTechnique(id) {
  return NORMAL_TECHNIQUES.find((item) => item.id === id) || NORMAL_TECHNIQUES[0];
}

function getRareTechnique(id) {
  return RARE_TECHNIQUES.find((item) => item.id === id) || null;
}

function getTitle(id) {
  return TITLES.find((item) => item.id === id) || null;
}

function getNormalTechniqueRewardQi(completedCountBefore = 0) {
  const ordinal = Math.max(Number(completedCountBefore) || 0, 0) + 1;
  if (ordinal === 1) return 500;
  if (ordinal <= 4) return 800;
  if (ordinal <= 8) return 1200;
  return 1500;
}

function getRareTechniqueFragmentTarget(ownedRareTechniqueIds = []) {
  const ownedCount = Array.isArray(ownedRareTechniqueIds) ? ownedRareTechniqueIds.length : 0;
  return ownedCount > 0 ? LATER_RARE_TECHNIQUE_FRAGMENT_TARGET : FIRST_RARE_TECHNIQUE_FRAGMENT_TARGET;
}

function hashToUnit(seed) {
  const text = String(seed || "");
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 10000) / 10000;
}

function calculateEncounterQi(seed) {
  return 100 + Math.floor(hashToUnit(`${seed}:encounter_qi`) * 901);
}

function encounterChance(validSteps) {
  if (validSteps < 1000) return 0;
  if (validSteps < 6000) return 0.15;
  if (validSteps < 12000) return 0.25;
  if (validSteps < 20000) return 0.35;
  return 0.4;
}

function chooseEncounter(validSteps, seed) {
  const chance = encounterChance(validSteps);
  if (chance <= 0 || hashToUnit(`${seed}:trigger`) >= chance) return null;

  const roll = hashToUnit(`${seed}:rarity`);
  let pool;
  let poolSeed;
  if (roll < 0.08) {
    pool = ENCOUNTERS.filter((item) => item.rarity === "major");
    poolSeed = "major";
  } else if (roll < 0.38) {
    pool = ENCOUNTERS.filter((item) => item.rarity === "rare");
    poolSeed = "rare";
  } else {
    pool = ENCOUNTERS.filter((item) => item.rarity === "common");
    poolSeed = "common";
  }
  const selected = pool[Math.floor(hashToUnit(`${seed}:${poolSeed}`) * pool.length)] || pool[0];
  return {
    ...selected,
    qi: calculateEncounterQi(seed),
  };
}

function applyEncounterReward({ user, reward }) {
  const normalized = normalizeUser(user);
  const fragmentsBefore = normalized.rareTechniqueFragments;
  let fragmentsAfter = fragmentsBefore + Math.max(Number(reward && reward.fragments) || 0, 0);
  const ownedRareTechniqueIds = [...normalized.ownedRareTechniqueIds];
  let synthesizedRareTechniqueId = "";

  while (ownedRareTechniqueIds.length < RARE_TECHNIQUES.length) {
    const requiredFragments = getRareTechniqueFragmentTarget(ownedRareTechniqueIds);
    if (fragmentsAfter < requiredFragments) break;
    const nextRare = RARE_TECHNIQUES.find((item) => !ownedRareTechniqueIds.includes(item.id));
    if (!nextRare) break;
    fragmentsAfter -= requiredFragments;
    ownedRareTechniqueIds.push(nextRare.id);
    if (!synthesizedRareTechniqueId) synthesizedRareTechniqueId = nextRare.id;
  }

  const activeRareTechniqueId = normalized.activeRareTechniqueId || ownedRareTechniqueIds[0] || "";
  return {
    fragmentsBefore,
    fragmentsAfter,
    fragmentsGained: Math.max(Number(reward && reward.fragments) || 0, 0),
    synthesizedRareTechniqueId,
    nextUser: {
      ...normalized,
      rareTechniqueFragments: fragmentsAfter,
      ownedRareTechniqueIds,
      activeRareTechniqueId,
    },
  };
}

function calculateRareBonus(baseDeltaQi, user, previousRareBonusQi = 0) {
  const activeRare = getRareTechnique(user.activeRareTechniqueId);
  if (!activeRare) return 0;
  const remainingCap = Math.max(DAILY_RARE_BONUS_CAP - (Number(previousRareBonusQi) || 0), 0);
  return Math.min(Math.floor(Math.max(Number(baseDeltaQi) || 0, 0) * activeRare.bonusRate), remainingCap);
}

function resolveNormalTechnique(user, today) {
  const yesterday = addDays(today, -1);
  const continuing = user.lastActiveDate === yesterday;
  const previousDay = Math.max(Number(user.normalTechniqueDay) || 0, 0);
  const shouldStartNext = previousDay >= 7;
  const nextIndex = user.techniqueCycleCount % NORMAL_TECHNIQUES.length;
  const current = shouldStartNext ? NORMAL_TECHNIQUES[nextIndex] : getTechnique(user.currentNormalTechniqueId);
  const day = continuing && !shouldStartNext ? Math.min(previousDay + 1, 7) : 1;
  const completed = day === 7;
  const completedCountBefore = Math.max(user.techniqueCycleCount, user.completedNormalTechniqueIds.length, 0);
  const rewardQi = completed ? getNormalTechniqueRewardQi(completedCountBefore) : 0;
  const completedNormalTechniqueIds = completed
    ? uniqueList([...user.completedNormalTechniqueIds, current.id])
    : user.completedNormalTechniqueIds;
  const techniqueCycleCount = completed ? Math.max(user.techniqueCycleCount + 1, completedNormalTechniqueIds.length) : user.techniqueCycleCount;
  const smallCycleCompleted = completed
    && techniqueCycleCount % SMALL_CYCLE_TECHNIQUE_COUNT === 0
    && techniqueCycleCount > (Number(user.smallCycleCount) || 0) * SMALL_CYCLE_TECHNIQUE_COUNT;
  const smallCycleRewardQi = smallCycleCompleted ? SMALL_CYCLE_REWARD_QI : 0;
  const smallCycleCount = smallCycleCompleted
    ? Math.floor(techniqueCycleCount / SMALL_CYCLE_TECHNIQUE_COUNT)
    : Number(user.smallCycleCount) || 0;

  return {
    id: current.id,
    name: current.name,
    theme: current.theme,
    day,
    completed,
    rewardQi,
    smallCycleCompleted,
    smallCycleRewardQi,
    completedNormalTechniqueIds,
    techniqueCycleCount,
    smallCycleCount,
  };
}

function computeTitleUnlocks({ user, afterUser, afterRealm, encounter, fragmentsGained, techniqueCompleted }) {
  const existing = new Set(user.unlockedTitleIds);
  const unlocks = [];
  const add = (id) => {
    if (!existing.has(id)) {
      existing.add(id);
      unlocks.push(id);
    }
  };

  add("first_cultivation");
  if (afterUser.streakDays >= 3) add("three_day_steps");
  if (afterUser.streakDays >= 7) add("seven_day_mark");
  if (afterUser.streakDays >= 10) add("ten_day_steps");
  if (afterUser.streakDays >= 14 || afterUser.techniqueCycleCount >= 2) add("two_cycles");
  if (afterUser.streakDays >= 21 || afterUser.techniqueCycleCount >= 3) add("three_cycles");
  if (afterUser.streakDays >= 30) add("month_walker");
  if (afterUser.streakDays >= 60) add("sixty_day_walker");
  if (afterUser.streakDays >= 100) add("hundred_day_walker");
  if (afterUser.streakDays >= 365) add("year_seed");
  if (afterUser.cumulativeValidSteps >= 10000) add("steps_10k");
  if (afterUser.cumulativeValidSteps >= 30000) add("steps_30k");
  if (afterUser.cumulativeValidSteps >= 50000) add("steady_steps_50k");
  if (afterUser.cumulativeValidSteps >= 100000) add("hundred_li");
  if (afterUser.cumulativeValidSteps >= 300000) add("steps_300k");
  if (afterUser.cumulativeValidSteps >= 500000) add("steps_500k");
  if (afterUser.cumulativeValidSteps >= 1000000) add("steps_1000k");
  if (afterUser.cumulativeValidSteps >= 3000000) add("steps_3000k");
  if (afterUser.cumulativeValidSteps >= 5000000) add("steps_5000k");
  if (afterRealm === "炼气二层" || afterRealm === "炼气三层") add("realm_lianqi_new");
  if (afterRealm === "炼气四层") add("realm_lianqi_done");
  if (["炼气七层", "炼气八层", "炼气九层"].includes(afterRealm)) add("realm_lianqi_seven");
  if (afterRealm === "炼气十三层") add("realm_lianqi_full");
  if (afterRealm.indexOf("筑基") === 0) add("realm_zhuji");
  if (afterRealm.indexOf("结丹") === 0 || afterRealm.indexOf("金丹") === 0) add("realm_jindan");
  if (afterRealm.indexOf("元婴") === 0) add("realm_yuanying");
  if (afterRealm.indexOf("化神") === 0) add("realm_huashen");
  if (afterRealm.indexOf("炼虚") === 0) add("realm_lianxu");
  if (afterRealm.indexOf("合体") === 0) add("realm_heti");
  if (afterRealm.indexOf("大乘") === 0) add("realm_dacheng");
  if (encounter) add("encounter_first");
  const encounterCount = Math.max(Number(afterUser.encounterCount) || 0, 0);
  if (encounterCount >= 3) add("encounter_three");
  if (encounterCount >= 7) add("encounter_seven");
  if (encounterCount >= 15) add("encounter_fifteen");
  const totalFragments = Math.max(Number(afterUser.totalFragmentsGained) || 0, 0);
  if (totalFragments >= 3) add("fragment_fate");
  if (totalFragments >= 10) add("fragment_ten");
  const rareCount = Array.isArray(afterUser.ownedRareTechniqueIds) ? afterUser.ownedRareTechniqueIds.length : 0;
  if (rareCount >= 1) add("rare_first");
  if (rareCount >= 3) add("rare_three");
  if (rareCount >= RARE_TECHNIQUES.length) add("rare_all");
  if (techniqueCompleted) add("technique_first_complete");
  if (afterUser.techniqueCycleCount >= 3) add("technique_three_complete");
  if (afterUser.techniqueCycleCount >= 7) add("technique_seven_complete");
  if (afterUser.smallCycleCount >= 1) add("small_cycle_first");
  if (afterUser.techniqueCycleCount >= NORMAL_TECHNIQUES.length) add("technique_all_complete");

  return {
    titleUnlockedIds: unlocks,
    unlockedTitleIds: Array.from(existing),
  };
}

function resolveActiveTitleId(currentActiveTitleId, titleResult) {
  const newlyUnlocked = titleResult.titleUnlockedIds || [];
  return newlyUnlocked[newlyUnlocked.length - 1]
    || currentActiveTitleId
    || titleResult.unlockedTitleIds[0]
    || "";
}

function settleExistingRecord({ user, existingRecord, rawSteps, today, seed, disableEncounter, forcedEncounter }) {
  const previousRawSteps = Math.max(Number(existingRecord.rawSteps) || 0, 0);
  const incomingRawSteps = Math.max(Number(rawSteps) || 0, 0);
  const reconciledTechnique = reconcileExistingTechniqueRecord(user, existingRecord);
  if (incomingRawSteps < previousRawSteps) {
    return {
      deltaQi: 0,
      deltaSteps: 0,
      stepRollback: true,
      overLimit: previousRawSteps > 20000,
      nextUser: user,
      todayRecord: {
        ...existingRecord,
        ...reconciledTechnique,
      },
      titleUnlockedIds: [],
      message: "本次同步步数低于已记录步数，今日修为保持不变。",
    };
  }

  const validSteps = Math.min(incomingRawSteps, 20000);
  const previousValidSteps = Math.min(previousRawSteps, 20000);
  const previousBaseQi = Number.isFinite(Number(existingRecord.baseQi))
    ? Math.max(Number(existingRecord.baseQi) || 0, 0)
    : calcQi(previousValidSteps);
  const targetBaseQi = calcQi(validSteps);
  const baseDeltaQi = Math.max(targetBaseQi - previousBaseQi, 0);
  const previousRareBonusQi = Math.max(Number(existingRecord.rareBonusQi) || 0, 0);
  const rareBonusQi = calculateRareBonus(baseDeltaQi, user, previousRareBonusQi);
  const deltaValidSteps = Math.max(validSteps - previousValidSteps, 0);

  let encounter = existingRecord.encounter || null;
  let encounterQi = 0;
  let fragmentsGained = 0;
  let synthesizedRareTechniqueId = "";
  let rewardUser = user;
  const previousEncounterQi = Math.max(Number(existingRecord.encounterQi) || 0, 0);
  const previousCheckedSteps = Math.max(Number(existingRecord.encounterCheckedSteps) || 0, 0);
  let encounterCheckedSteps = Math.max(previousCheckedSteps, validSteps);

  if (!disableEncounter && !encounter && validSteps > previousCheckedSteps) {
    encounter = forcedEncounter || chooseEncounter(validSteps, `${seed}:${validSteps}`);
    if (encounter) {
      encounterQi = Math.max(Number(encounter.qi) || 0, 0);
      const reward = applyEncounterReward({ user: rewardUser, reward: encounter });
      rewardUser = reward.nextUser;
      fragmentsGained = reward.fragmentsGained;
      synthesizedRareTechniqueId = reward.synthesizedRareTechniqueId;
    }
  }

  const deltaQi = baseDeltaQi + rareBonusQi + encounterQi;
  const beforeQi = Number(user.totalQi) || 0;
  const afterQi = beforeQi + deltaQi;
  const afterRealm = getRealm(afterQi);
  const afterUserDraft = {
    ...rewardUser,
    totalQi: afterQi,
    currentRealm: afterRealm,
    cumulativeValidSteps: rewardUser.cumulativeValidSteps + deltaValidSteps,
    totalFragmentsGained: Math.max(Number(rewardUser.totalFragmentsGained) || 0, 0) + fragmentsGained,
    encounterCount: Math.max(Number(rewardUser.encounterCount) || 0, 0) + (encounter ? 1 : 0),
  };
  const titleResult = computeTitleUnlocks({
    user,
    afterUser: afterUserDraft,
    afterRealm,
    encounter,
    fragmentsGained,
    techniqueCompleted: false,
  });
  const nextUser = {
    ...afterUserDraft,
    unlockedTitleIds: titleResult.unlockedTitleIds,
    activeTitleId: resolveActiveTitleId(afterUserDraft.activeTitleId, titleResult),
  };
  const previousQiGained = Math.max(Number(existingRecord.qiGained) || previousBaseQi, 0);
  const todayRecord = {
    ...existingRecord,
    rawSteps: incomingRawSteps,
    validSteps,
    baseQi: targetBaseQi,
    rareBonusQi: previousRareBonusQi + rareBonusQi,
    normalTechniqueRewardQi: Math.max(Number(existingRecord.normalTechniqueRewardQi) || 0, 0),
    smallCycleRewardQi: Math.max(Number(existingRecord.smallCycleRewardQi) || 0, 0),
    encounterQi: previousEncounterQi + encounterQi,
    qiGained: previousQiGained + deltaQi,
    realm: afterRealm,
    ...reconciledTechnique,
    encounter,
    encounterCheckedSteps,
    fragmentsGained: Math.max(Number(existingRecord.fragmentsGained) || 0, 0) + fragmentsGained,
    synthesizedRareTechniqueId: existingRecord.synthesizedRareTechniqueId || synthesizedRareTechniqueId,
    titleUnlockedIds: uniqueList([...(existingRecord.titleUnlockedIds || []), ...titleResult.titleUnlockedIds]),
  };

  return {
    deltaQi,
    deltaSteps: Math.max(incomingRawSteps - previousRawSteps, 0),
    baseDeltaQi,
    rareBonusDeltaQi: rareBonusQi,
    encounterQi,
    smallCycleRewardQi: 0,
    overLimit: incomingRawSteps > 20000,
    nextUser,
    todayRecord,
    titleUnlockedIds: titleResult.titleUnlockedIds,
    fragmentsGained,
    synthesizedRareTechniqueId,
    encounter,
    message: deltaQi > 0 ? `新增炼化 ${deltaQi} 灵气` : "今日步数暂无新增，修为保持不变。",
  };
}

function settleNewRecord({ user, rawSteps, today, seed, disableEncounter, forcedEncounter }) {
  const incomingRawSteps = Math.max(Number(rawSteps) || 0, 0);
  const validSteps = Math.min(incomingRawSteps, 20000);
  const baseQi = calcQi(validSteps);
  const yesterday = addDays(today, -1);
  const previousStreak = Number(user.streakDays) || 0;
  const streakDays = user.lastActiveDate === yesterday ? previousStreak + 1 : 1;
  const maxStreakDays = Math.max(Number(user.maxStreakDays) || 0, streakDays);
  const technique = resolveNormalTechnique(user, today);
  const rareBonusQi = calculateRareBonus(baseQi, user, 0);

  let encounter = null;
  let encounterQi = 0;
  let fragmentsGained = 0;
  let synthesizedRareTechniqueId = "";
  let rewardUser = user;
  if (!disableEncounter) {
    encounter = forcedEncounter || chooseEncounter(validSteps, `${seed}:${validSteps}`);
    if (encounter) {
      encounterQi = Math.max(Number(encounter.qi) || 0, 0);
      const reward = applyEncounterReward({ user: rewardUser, reward: encounter });
      rewardUser = reward.nextUser;
      fragmentsGained = reward.fragmentsGained;
      synthesizedRareTechniqueId = reward.synthesizedRareTechniqueId;
    }
  }

  const deltaQi = baseQi + rareBonusQi + technique.rewardQi + technique.smallCycleRewardQi + encounterQi;
  const beforeQi = Number(user.totalQi) || 0;
  const afterQi = beforeQi + deltaQi;
  const afterRealm = getRealm(afterQi);
  const afterUserDraft = {
    ...rewardUser,
    lastActiveDate: today,
    totalQi: afterQi,
    currentRealm: afterRealm,
    streakDays,
    maxStreakDays,
    cumulativeValidSteps: rewardUser.cumulativeValidSteps + validSteps,
    totalFragmentsGained: Math.max(Number(rewardUser.totalFragmentsGained) || 0, 0) + fragmentsGained,
    encounterCount: Math.max(Number(rewardUser.encounterCount) || 0, 0) + (encounter ? 1 : 0),
    currentNormalTechniqueId: technique.id,
    normalTechniqueDay: technique.day,
    completedNormalTechniqueIds: technique.completedNormalTechniqueIds,
    techniqueCycleCount: technique.techniqueCycleCount,
    smallCycleCount: technique.smallCycleCount,
  };
  const titleResult = computeTitleUnlocks({
    user,
    afterUser: afterUserDraft,
    afterRealm,
    encounter,
    fragmentsGained,
    techniqueCompleted: technique.completed,
  });
  const nextUser = {
    ...afterUserDraft,
    unlockedTitleIds: titleResult.unlockedTitleIds,
    activeTitleId: resolveActiveTitleId(afterUserDraft.activeTitleId, titleResult),
  };
  const todayRecord = {
    date: today,
    rawSteps: incomingRawSteps,
    validSteps,
    baseQi,
    rareBonusQi,
    normalTechniqueRewardQi: technique.rewardQi,
    smallCycleRewardQi: technique.smallCycleRewardQi,
    encounterQi,
    qiGained: deltaQi,
    realm: afterRealm,
    normalTechniqueId: technique.id,
    normalTechniqueName: technique.name,
    normalTechniqueDay: technique.day,
    normalTechniqueCompleted: technique.completed,
    encounter,
    encounterCheckedSteps: validSteps,
    fragmentsGained,
    synthesizedRareTechniqueId,
    titleUnlockedIds: titleResult.titleUnlockedIds,
  };

  return {
    deltaQi,
    deltaSteps: incomingRawSteps,
    baseDeltaQi: baseQi,
    rareBonusDeltaQi: rareBonusQi,
    encounterQi,
    smallCycleRewardQi: technique.smallCycleRewardQi,
    overLimit: incomingRawSteps > 20000,
    nextUser,
    todayRecord,
    titleUnlockedIds: titleResult.titleUnlockedIds,
    fragmentsGained,
    synthesizedRareTechniqueId,
    encounter,
    message: incomingRawSteps > 20000 ? "今日肉身承载已达上限，多余灵气散入天地。" : `炼化完成，获得 ${deltaQi} 灵气`,
  };
}

function settleCultivation({ user, existingRecord, rawSteps, today, seed, disableEncounter = false, forcedEncounter = null }) {
  const normalized = normalizeUser(user);
  if (existingRecord) {
    return settleExistingRecord({ user: normalized, existingRecord, rawSteps, today, seed, disableEncounter, forcedEncounter });
  }
  return settleNewRecord({ user: normalized, rawSteps, today, seed, disableEncounter, forcedEncounter });
}

module.exports = {
  REALMS,
  NORMAL_TECHNIQUES,
  RARE_TECHNIQUES,
  TITLES,
  ENCOUNTERS,
  DAILY_RARE_BONUS_CAP,
  NORMAL_TECHNIQUE_REWARD_QI,
  FIRST_RARE_TECHNIQUE_FRAGMENT_TARGET,
  LATER_RARE_TECHNIQUE_FRAGMENT_TARGET,
  SMALL_CYCLE_TECHNIQUE_COUNT,
  SMALL_CYCLE_REWARD_QI,
  calcQi,
  getRealm,
  getTechnique,
  getRareTechnique,
  getTitle,
  getNormalTechniqueRewardQi,
  getRareTechniqueFragmentTarget,
  createDefaultUser,
  normalizeUser,
  chooseEncounter,
  calculateEncounterQi,
  applyEncounterReward,
  calculateRareBonus,
  settleCultivation,
};
