const { createDefaultUser } = require("./cultivationLogic");
const { formatChinaDate } = require("./date");
const { buildAnonymousAlias } = require("./identity");
function isNotFound(error) {
  return /document.*(?:not exist|not found)|cannot find document with _id|DOCUMENT_NOT_FOUND/i.test(String(error?.errMsg || error?.message || error?.code || ""));
}
async function readOptional(db, collection, id) {
  try { return (await db.collection(collection).doc(id).get()).data || null; }
  catch (error) { if (isNotFound(error)) return null; throw error; }
}
function createdDate(value) {
  const time = value instanceof Date ? value.getTime() : typeof value === "number" ? value : NaN;
  return Number.isFinite(time) ? formatChinaDate(time) : "";
}
async function ensureUser(db, openid, now = Date.now()) {
  const today = formatChinaDate(now);
  const candidate = await readOptional(db, "users", openid);
  let earliest = "";
  if (candidate && !candidate.joinedDate && !createdDate(candidate.createdAt)) {
    const response = await db.collection("daily_steps").where({ openid }).orderBy("date", "asc").limit(1).get();
    earliest = response.data?.[0]?.date || "";
  }
  return db.runTransaction(async (tx) => {
    const existing = await readOptional(tx, "users", openid);
    if (existing) {
      const patch = {};
      if (!existing.joinedDate) patch.joinedDate = createdDate(existing.createdAt) || earliest || today;
      if (!existing.recoveryStartDate) patch.recoveryStartDate = today;
      if (!existing.alias) patch.alias = buildAnonymousAlias(openid);
      if (Object.keys(patch).length) await tx.collection("users").doc(openid).update({ data: patch });
      return { ...existing, ...patch };
    }
    const user = { ...createDefaultUser(), alias: buildAnonymousAlias(openid), joinedDate: today, recoveryStartDate: today,
      growthVersion: 0, profileVersion: 0, createdAt: now };
    await tx.collection("users").doc(openid).set({ data: user });
    return user;
  });
}
module.exports = { readOptional, ensureUser };
