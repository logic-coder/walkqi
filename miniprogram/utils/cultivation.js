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

const FIRST_RARE_TECHNIQUE_FRAGMENT_TARGET = 5;
const LATER_RARE_TECHNIQUE_FRAGMENT_TARGET = 7;

function getRareTechniqueFragmentTarget(ownedRareTechniqueIds = []) {
  const ownedCount = Array.isArray(ownedRareTechniqueIds) ? ownedRareTechniqueIds.length : 0;
  return ownedCount > 0 ? LATER_RARE_TECHNIQUE_FRAGMENT_TARGET : FIRST_RARE_TECHNIQUE_FRAGMENT_TARGET;
}

function calcQi(steps) {
  const safeSteps = Math.max(Math.min(Number(steps) || 0, 20000), 0);
  const s1 = Math.min(safeSteps, 6000) * 1.0;
  const s2 = Math.max(Math.min(safeSteps, 12000) - 6000, 0) * 0.5;
  const s3 = Math.max(Math.min(safeSteps, 20000) - 12000, 0) * 0.2;
  return Math.floor(s1 + s2 + s3);
}

function formatFriendlyNumber(value) {
  const number = Math.max(Math.floor(Number(value) || 0), 0);
  if (number < 10000) return String(number);

  const tenThousands = number / 10000;
  if (Number.isInteger(tenThousands)) {
    const exactNames = {
      1: "一万",
      2: "两万",
      3: "三万",
      4: "四万",
      5: "五万",
      6: "六万",
      7: "七万",
      8: "八万",
      9: "九万",
    };
    return exactNames[tenThousands] || `${tenThousands}万`;
  }

  const compact = Math.round(tenThousands * 10) / 10;
  return `${String(compact).replace(/\.0$/, "")}万`;
}

function getRealm(totalQi) {
  const qi = Math.max(Number(totalQi) || 0, 0);
  let realm = REALMS[0];
  for (let i = 0; i < REALMS.length; i += 1) {
    if (qi >= REALMS[i].minQi) {
      realm = REALMS[i];
    }
  }
  return realm;
}

function getNextRealm(totalQi) {
  const qi = Math.max(Number(totalQi) || 0, 0);
  return REALMS.find((realm) => realm.minQi > qi) || null;
}

function getRealmGroup(realmName) {
  const realm = REALMS.find((item) => item.name === realmName);
  return realm ? realm.group : "";
}

function getRealmProgress(totalQi) {
  const qi = Math.max(Number(totalQi) || 0, 0);
  const current = getRealm(qi);
  const next = getNextRealm(qi);

  if (!next) {
    return {
      current,
      next: null,
      percent: 100,
      remainingQi: 0,
    };
  }

  const span = next.minQi - current.minQi;
  const gained = qi - current.minQi;
  return {
    current,
    next,
    percent: Math.max(Math.min(Math.floor((gained / span) * 100), 100), 0),
    remainingQi: next.minQi - qi,
  };
}

module.exports = {
  REALMS,
  NORMAL_TECHNIQUES,
  RARE_TECHNIQUES,
  TITLES,
  FIRST_RARE_TECHNIQUE_FRAGMENT_TARGET,
  LATER_RARE_TECHNIQUE_FRAGMENT_TARGET,
  getRareTechniqueFragmentTarget,
  calcQi,
  formatFriendlyNumber,
  getRealm,
  getNextRealm,
  getRealmGroup,
  getRealmProgress,
};
