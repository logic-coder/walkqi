const DAY_MS = 86400000;
function formatChinaDate(time = Date.now()) {
  return new Date(Number(time) + 8 * 3600000).toISOString().slice(0, 10);
}
function chinaTimeMs(date, hour = 0, minute = 0) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Invalid date");
  return Date.parse(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+08:00`);
}
function addDays(date, days) { return formatChinaDate(chinaTimeMs(date) + days * DAY_MS); }
module.exports = { DAY_MS, formatChinaDate, chinaTimeMs, addDays };
