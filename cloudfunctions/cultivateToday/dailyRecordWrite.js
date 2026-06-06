function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function shouldSetDailyRecord(existingRecord = {}, todayRecord = {}) {
  return existingRecord.encounter === null && isPlainObject(todayRecord.encounter);
}

function buildDailyRecordSetData(record = {}) {
  const { _id, ...data } = record;
  return data;
}

module.exports = {
  shouldSetDailyRecord,
  buildDailyRecordSetData,
};
