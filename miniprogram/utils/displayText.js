/**
 * 前端本地文案表 —— 仅用于 realm 页面展示
 *
 * 规则：
 * - 不进入云函数，不改变目录数据契约
 * - 不影响修炼、解锁、称号佩戴和稀有功法切换逻辑
 * - 所有 key 对应 cultivation.js 里的 id / name
 */

// 称号短描述：用于称号墙顶部"当前印记"区域
// 键名对应 TITLES 里的 id
const TITLE_DESCRIPTIONS = {
  first_cultivation: "初入山门，灵息方始",
  three_day_steps: "步履初稳，心息渐定",
  seven_day_mark: "七日不辍，初证道心",
  ten_day_steps: "十日守步，行必有恒",
  two_cycles: "二七不辍，渐入佳境",
  three_cycles: "三七成习，修行有常",
  month_walker: "月下行者，步履如流",
  sixty_day_walker: "双月行修，心志弥坚",
  hundred_day_walker: "百日不息，道心稳固",
  year_seed: "岁始行愿，长年可期",
  steps_10k: "万步初记，足迹初成",
  steps_30k: "三万履痕，步步为营",
  steady_steps_50k: "千阶不息，拾级而上",
  hundred_li: "百里行修，志在远方",
  steps_300k: "三十万步，长途始见",
  steps_500k: "云路半程，前路犹长",
  steps_1000k: "百万行者，大步行来",
  steps_3000k: "长路入心，步步归真",
  steps_5000k: "万里有痕，行止有道",
  realm_lianqi_new: "炼气新修，灵息初聚",
  realm_lianqi_done: "炼气有成，根基初立",
  realm_lianqi_seven: "炼气渐深，气海微澜",
  realm_lianqi_full: "炼气圆融，蓄势待发",
  realm_zhuji: "筑基行者，道基初奠",
  realm_jindan: "金丹问道，内景初明",
  realm_yuanying: "元婴闻道，神意初生",
  realm_huashen: "化神远行，神游太虚",
  realm_lianxu: "炼虚观云，虚实相生",
  realm_heti: "合体同尘，万法归宗",
  realm_dacheng: "大乘临风，一念通天",
  encounter_first: "奇遇初逢，天机偶现",
  encounter_three: "三遇清风，缘分渐深",
  encounter_seven: "七遇有缘，道不孤行",
  encounter_fifteen: "行中多见，处处是缘",
  fragment_fate: "残卷有缘，秘法初窥",
  fragment_ten: "十页成章，真意渐显",
  rare_first: "参悟初成，秘法入怀",
  rare_three: "三经入怀，道藏渐丰",
  rare_all: "群经略通，万法归心",
  technique_first_complete: "功法初成，修行有术",
  technique_three_complete: "三法有据，路径渐明",
  technique_seven_complete: "七法相续，小周天成",
  small_cycle_first: "小周天初转，气息周流",
  technique_all_complete: "十二法周，功法圆满",
};

// 普通功法心得：用于已完成功法的展示
// 键名对应 NORMAL_TECHNIQUES 里的 id
const NORMAL_TECHNIQUE_INSIGHTS = {
  buxu_yinqi: "步履之间，气息自然跟随。不求速进，但求每一步都落在呼吸上。",
  morning_tuna: "清晨之气最清，吐故纳新，一日之基由此奠定。连续修行，心息渐稳。",
  songfeng_naxi: "行路时风声过耳，不必刻意捕捉，让气息随步子自然起伏就好。",
  shijing_xingqi: "石径蜿蜒，每一步都踏实。本周行走的每一步，都是修行的痕迹。",
  yunying_tiaoxi: "云影随行，不必追逐。调息如云，轻盈而不散乱，自有章法。",
  yulu_yangyuan: "晨露养元，点滴成溪。早晚归来的那一段路，最养根基。",
  guiyuan_zhoutian: "七法修完，气息自然周流。小周天不是终点，而是新的起点。",
  tingfeng_ningshen: "风声是最好的师父。不求疾行，只求每一步都听得见自己的呼吸。",
  mingdeng_shouxin: "明灯在心，不必外求。守住今日这一步，明日自然可以接续。",
  qingzhu_yangqi: "青竹有节，步步养气。清稳自持，不急不躁，气息自然深沉。",
  shanmen_dingbu: "回到山门的那段路，最适合定步。日日有痕，功到自然成。",
  xuanwei_daoyin: "导引之法，不在奇而在常。长路之上，息随步转，自然合道。",
};

// 稀有功法心得：用于已拥有稀有功法的展示
// 键名对应 RARE_TECHNIQUES 里的 id
const RARE_TECHNIQUE_INSIGHTS = {
  taiyi_buxu: "太乙步虚，以虚御实。每一步都走在虚实之间，气息反而更加凝实。",
  qingwei_yinqi: "青微之气，细若游丝却绵长不绝。引气入体，如春雨润物无声。",
  zifu_naxi: "紫府为气之海，纳息至此，自然沉稳。不必强求，气息自会找到归处。",
  yuqing_guiyuan: "七日归元，气归丹田。修炼不在多，在于每一次都完整周全。",
  xuandu_zhoutian: "玄都小周天，以心引气，以气引步。长期积累，自有神异。",
  yunzhuan_ningzhen: "云篆凝真，字字珠玑。心息凝定之时，真意自然显现。",
  beidou_lvxing: "北斗为引，步履为凭。长路行愿，每一步都走在星辰指引之上。",
  taishang_qingxu: "清虚圆融，万法归一。不求而得，不修而修，自然入道。",
};

// 未开始普通功法的提示文案
const NORMAL_TECHNIQUE_LOCKED_HINT = "后续修行可习得";

// 稀有功法残卷文案模板，使用 {current} 和 {target} 作为占位符
const RARE_FRAGMENT_TEMPLATE = "残卷 {current}/{target}";

module.exports = {
  TITLE_DESCRIPTIONS,
  NORMAL_TECHNIQUE_INSIGHTS,
  RARE_TECHNIQUE_INSIGHTS,
  NORMAL_TECHNIQUE_LOCKED_HINT,
  RARE_FRAGMENT_TEMPLATE,
};
