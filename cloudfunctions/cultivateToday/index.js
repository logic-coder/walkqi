const cloud = require("wx-server-sdk");
const {
  NORMAL_TECHNIQUES,
  RARE_TECHNIQUES,
  TITLES,
  getRealm,
  createDefaultUser,
  normalizeUser,
  settleCultivation,
  getTechnique,
  getRareTechnique,
  getTitle,
  getRareTechniqueFragmentTarget,
} = require("./cultivationLogic");
const {
  shouldSetDailyRecord,
  buildDailyRecordSetData,
} = require("./dailyRecordWrite");
const { updateWeeklyRanking } = require("./weeklyRanking");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV,
});

const db = cloud.database();
const SMALL_CYCLE_TECHNIQUE_COUNT = 7;

function formatChinaDate(time = Date.now()) {
  return new Date(time + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function ensureCollection(name) {
  try {
    await db.createCollection(name);
  } catch (err) {
    // Existing collections throw; that state is fine for this app.
  }
}

async function getDoc(collection, id) {
  try {
    const resp = await db.collection(collection).doc(id).get();
    return resp.data || null;
  } catch (err) {
    return null;
  }
}

function buildUserForWrite(user) {
  return {
    lastActiveDate: user.lastActiveDate,
    totalQi: Number(user.totalQi) || 0,
    currentRealm: user.currentRealm || getRealm(Number(user.totalQi) || 0),
    streakDays: Number(user.streakDays) || 0,
    maxStreakDays: Number(user.maxStreakDays) || 0,
    cumulativeValidSteps: Number(user.cumulativeValidSteps) || 0,
    currentNormalTechniqueId: user.currentNormalTechniqueId,
    normalTechniqueDay: Number(user.normalTechniqueDay) || 0,
    completedNormalTechniqueIds: user.completedNormalTechniqueIds || [],
    techniqueCycleCount: Number(user.techniqueCycleCount) || 0,
    smallCycleCount: Number(user.smallCycleCount) || 0,
    rareTechniqueFragments: Number(user.rareTechniqueFragments) || 0,
    ownedRareTechniqueIds: user.ownedRareTechniqueIds || [],
    activeRareTechniqueId: user.activeRareTechniqueId || "",
    unlockedTitleIds: user.unlockedTitleIds || [],
    activeTitleId: user.activeTitleId || "",
  };
}

function buildSmallCycleView(user) {
  const techniqueCycleCount = Number(user.techniqueCycleCount) || 0;
  const smallCycleCount = Math.max(Number(user.smallCycleCount) || 0, Math.floor(techniqueCycleCount / SMALL_CYCLE_TECHNIQUE_COUNT), 0);
  const smallCycleProgress = techniqueCycleCount % SMALL_CYCLE_TECHNIQUE_COUNT;
  return {
    smallCycleCount,
    smallCycleProgress,
    smallCycleProgressText: `小周天 ${smallCycleProgress}/${SMALL_CYCLE_TECHNIQUE_COUNT} 门`,
  };
}

function findNextNormalTechnique(user) {
  const offset = Number(user.normalTechniqueDay) > 0 && Number(user.normalTechniqueDay) < 7 ? 1 : 0;
  const index = ((Number(user.techniqueCycleCount) || 0) + offset) % NORMAL_TECHNIQUES.length;
  return NORMAL_TECHNIQUES[index] || NORMAL_TECHNIQUES[0];
}

function enrichProfile(user, todayRecord) {
  const normalized = normalizeUser(user);
  const currentTechnique = getTechnique(normalized.currentNormalTechniqueId);
  const nextNormalTechnique = findNextNormalTechnique(normalized);
  const activeRareTechnique = getRareTechnique(normalized.activeRareTechniqueId);
  const activeTitle = getTitle(normalized.activeTitleId);

  return {
    ...buildUserForWrite(normalized),
    currentTechnique: {
      id: currentTechnique.id,
      name: currentTechnique.name,
      theme: currentTechnique.theme,
      day: normalized.normalTechniqueDay,
      completed: normalized.normalTechniqueDay >= 7,
    },
    nextNormalTechnique,
    ...buildSmallCycleView(normalized),
    activeRareTechnique,
    rareTechniqueFragmentTarget: getRareTechniqueFragmentTarget(normalized.ownedRareTechniqueIds),
    activeTitle,
    catalogs: {
      normalTechniques: NORMAL_TECHNIQUES,
      rareTechniques: RARE_TECHNIQUES,
      titles: TITLES,
    },
    todayCultivated: Boolean(todayRecord),
    todayRecord,
  };
}

async function ensureUser(openid) {
  await ensureCollection("users");
  const existing = await getDoc("users", openid);
  if (existing) return normalizeUser(existing);

  const user = {
    ...createDefaultUser(),
    createdAt: db.serverDate(),
  };

  try {
    await db.collection("users").doc(openid).set({ data: user });
  } catch (err) {
    const afterRace = await getDoc("users", openid);
    if (afterRace) return normalizeUser(afterRace);
    throw err;
  }
  return normalizeUser(user);
}

async function updateWeeklyRankingSafely(openid, user, today) {
  try {
    const activeTitle = getTitle(user.activeTitleId);
    await updateWeeklyRanking({
      db,
      openid,
      user,
      activeTitleName: activeTitle ? activeTitle.name : "未获称号",
      today,
    });
  } catch (err) {
    console.warn("weekly ranking update failed", err);
  }
}

exports.main = async (event) => {
  try {
    const wxContext = cloud.getWXContext();
    const openid = wxContext.OPENID;
    const today = formatChinaDate();
    const docId = `${openid}_${today}`;

    if (!openid) {
      return { success: false, errMsg: "未获取到 openid" };
    }

    await Promise.all([
      ensureCollection("users"),
      ensureCollection("daily_steps"),
      ensureCollection("cultivation_logs"),
      ensureCollection("weekly_rankings"),
    ]);

    const user = await ensureUser(openid);
    const existingRecord = await getDoc("daily_steps", docId);
    const settlement = settleCultivation({
      user,
      existingRecord,
      rawSteps: event.rawSteps,
      today,
      seed: `${openid}_${today}`,
    });

    if (!existingRecord && Number(event.rawSteps) <= 0) {
      return {
        success: false,
        errMsg: "今日暂未读取到步数，行走后再来修行。",
      };
    }

    if (settlement.stepRollback) {
      await updateWeeklyRankingSafely(openid, user, today);
      return {
        success: true,
        alreadyCultivated: true,
        cumulativeSettlement: true,
        deltaQi: 0,
        deltaSteps: 0,
        overLimit: settlement.overLimit,
        message: settlement.message,
        data: enrichProfile(user, existingRecord),
      };
    }

    const nextUser = buildUserForWrite(settlement.nextUser);
    const todayRecord = {
      ...settlement.todayRecord,
      openid,
      date: today,
      lastCultivatedAt: db.serverDate(),
      updatedAt: db.serverDate(),
    };
    if (!existingRecord) {
      todayRecord.cultivatedAt = db.serverDate();
    }

    if (existingRecord && shouldSetDailyRecord(existingRecord, todayRecord)) {
      await db.collection("daily_steps").doc(docId).set({
        data: buildDailyRecordSetData(todayRecord),
      });
    } else if (existingRecord) {
      await db.collection("daily_steps").doc(docId).update({
        data: {
          rawSteps: todayRecord.rawSteps,
          validSteps: todayRecord.validSteps,
          baseQi: todayRecord.baseQi,
          rareBonusQi: todayRecord.rareBonusQi,
          normalTechniqueRewardQi: todayRecord.normalTechniqueRewardQi,
          smallCycleRewardQi: todayRecord.smallCycleRewardQi,
          normalTechniqueId: todayRecord.normalTechniqueId,
          normalTechniqueName: todayRecord.normalTechniqueName,
          normalTechniqueDay: todayRecord.normalTechniqueDay,
          normalTechniqueCompleted: todayRecord.normalTechniqueCompleted,
          encounterQi: todayRecord.encounterQi,
          qiGained: todayRecord.qiGained,
          realm: todayRecord.realm,
          encounter: todayRecord.encounter,
          encounterCheckedSteps: todayRecord.encounterCheckedSteps,
          fragmentsGained: todayRecord.fragmentsGained,
          synthesizedRareTechniqueId: todayRecord.synthesizedRareTechniqueId,
          titleUnlockedIds: todayRecord.titleUnlockedIds,
          lastCultivatedAt: db.serverDate(),
          updatedAt: db.serverDate(),
        },
      });
    } else {
      await db.collection("daily_steps").doc(docId).set({ data: todayRecord });
    }

    await db.collection("users").doc(openid).update({
      data: {
        ...nextUser,
        updatedAt: db.serverDate(),
      },
    });

    await db.collection("cultivation_logs").add({
      data: {
        openid,
        date: today,
        action: existingRecord ? "cultivate_delta" : "cultivate",
        beforeQi: Number(user.totalQi) || 0,
        afterQi: Number(nextUser.totalQi) || 0,
        beforeRealm: user.currentRealm || getRealm(Number(user.totalQi) || 0),
        afterRealm: nextUser.currentRealm,
        previousRawSteps: existingRecord ? Number(existingRecord.rawSteps) || 0 : 0,
        rawSteps: todayRecord.rawSteps,
        previousQiGained: existingRecord ? Number(existingRecord.qiGained) || 0 : 0,
        qiGained: todayRecord.qiGained,
        deltaSteps: settlement.deltaSteps,
        deltaQi: settlement.deltaQi,
        baseQi: todayRecord.baseQi,
        baseDeltaQi: settlement.baseDeltaQi,
        rareBonusQi: todayRecord.rareBonusQi,
        rareBonusDeltaQi: settlement.rareBonusDeltaQi,
        normalTechniqueRewardQi: todayRecord.normalTechniqueRewardQi,
        smallCycleRewardQi: settlement.smallCycleRewardQi,
        encounterQi: settlement.encounterQi,
        fragmentsGained: settlement.fragmentsGained,
        synthesizedRareTechniqueId: settlement.synthesizedRareTechniqueId,
        activeRareTechniqueId: nextUser.activeRareTechniqueId,
        encounterId: settlement.encounter ? settlement.encounter.id : "",
        titleUnlockedIds: settlement.titleUnlockedIds,
        overLimit: settlement.overLimit,
        createdAt: db.serverDate(),
      },
    });

    await updateWeeklyRankingSafely(openid, nextUser, today);

    return {
      success: true,
      alreadyCultivated: existingRecord ? settlement.deltaQi === 0 : false,
      cumulativeSettlement: true,
      deltaQi: settlement.deltaQi,
      deltaSteps: settlement.deltaSteps,
      overLimit: settlement.overLimit,
      encounter: settlement.encounter,
      fragmentsGained: settlement.fragmentsGained,
      synthesizedRareTechniqueId: settlement.synthesizedRareTechniqueId,
      titleUnlockedIds: settlement.titleUnlockedIds,
      smallCycleRewardQi: settlement.smallCycleRewardQi,
      message: settlement.message,
      data: enrichProfile(nextUser, todayRecord),
    };
  } catch (err) {
    return {
      success: false,
      errMsg: err.message || String(err),
    };
  }
};
