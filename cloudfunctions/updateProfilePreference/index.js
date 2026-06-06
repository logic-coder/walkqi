const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();

const RARE_TECHNIQUE_IDS = [
  "taiyi_buxu",
  "qingwei_yinqi",
  "zifu_naxi",
  "yuqing_guiyuan",
  "xuandu_zhoutian",
  "yunzhuan_ningzhen",
  "beidou_lvxing",
  "taishang_qingxu",
];

const TITLE_IDS = [
  "first_cultivation",
  "three_day_steps",
  "seven_day_mark",
  "ten_day_steps",
  "two_cycles",
  "three_cycles",
  "month_walker",
  "sixty_day_walker",
  "hundred_day_walker",
  "year_seed",
  "steps_10k",
  "steps_30k",
  "steady_steps_50k",
  "hundred_li",
  "steps_300k",
  "steps_500k",
  "steps_1000k",
  "steps_3000k",
  "steps_5000k",
  "realm_lianqi_new",
  "realm_lianqi_done",
  "realm_lianqi_seven",
  "realm_lianqi_full",
  "realm_zhuji",
  "realm_jindan",
  "realm_yuanying",
  "realm_huashen",
  "realm_lianxu",
  "realm_heti",
  "realm_dacheng",
  "encounter_first",
  "encounter_three",
  "encounter_seven",
  "encounter_fifteen",
  "fragment_fate",
  "fragment_ten",
  "rare_first",
  "rare_three",
  "rare_all",
  "technique_first_complete",
  "technique_three_complete",
  "technique_seven_complete",
  "small_cycle_first",
  "technique_all_complete",
];

async function getDoc(collection, id) {
  try {
    const resp = await db.collection(collection).doc(id).get();
    return resp.data || null;
  } catch (err) {
    return null;
  }
}

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const type = event.type;
    const id = event.id || "";

    if (!openid) {
      return { success: false, errMsg: "未获取到 openid" };
    }

    const user = await getDoc("users", openid);
    if (!user) {
      return { success: false, errMsg: "用户状态不存在，请先完成一次修行。" };
    }

    if (type === "title") {
      const unlockedTitleIds = Array.isArray(user.unlockedTitleIds) ? user.unlockedTitleIds : [];
      if (!TITLE_IDS.includes(id) || !unlockedTitleIds.includes(id)) {
        return { success: false, errMsg: "尚未获得该称号。" };
      }
      await db.collection("users").doc(openid).update({
        data: {
          activeTitleId: id,
          updatedAt: db.serverDate(),
        },
      });
      return { success: true, data: { activeTitleId: id } };
    }

    if (type === "rareTechnique") {
      const ownedRareTechniqueIds = Array.isArray(user.ownedRareTechniqueIds) ? user.ownedRareTechniqueIds : [];
      if (!RARE_TECHNIQUE_IDS.includes(id) || !ownedRareTechniqueIds.includes(id)) {
        return { success: false, errMsg: "尚未参悟该稀缺功法。" };
      }
      await db.collection("users").doc(openid).update({
        data: {
          activeRareTechniqueId: id,
          updatedAt: db.serverDate(),
        },
      });
      return { success: true, data: { activeRareTechniqueId: id } };
    }

    return { success: false, errMsg: "未知的偏好类型。" };
  } catch (err) {
    return {
      success: false,
      errMsg: err.message || String(err),
    };
  }
};
