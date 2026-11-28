const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const source = path.join(root, "shared");
const targets = {
  cultivateToday: ["date", "identity", "cultivationLogic", "profile", "persistence", "settlementWindow", "weRun"],
  getProfile: ["date", "identity", "cultivationLogic", "profile", "persistence"],
  updateProfilePreference: ["date", "identity", "cultivationLogic", "profile", "persistence"],
  getRecentLogs: ["date", "identity", "cultivationLogic", "profile"],
  getWeeklyLeaderboard: ["date", "identity"],
  syncWeRunData: ["date", "weRun"],
};
const check = process.argv.includes("--check");
let invalid = false;
function copy(name, directory) {
  const content = fs.readFileSync(path.join(source, `${name}.js`), "utf8");
  const target = path.join(directory, `${name}.js`);
  if (check) {
    if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== content) { console.error(`Stale shared file: ${target}`); invalid = true; }
  } else { fs.mkdirSync(directory, { recursive: true }); fs.writeFileSync(target, content); }
}
for (const [name, modules] of Object.entries(targets)) {
  for (const module of modules) copy(module, path.join(root, "cloudfunctions", name, "shared"));
}
copy("date", path.join(root, "miniprogram", "utils", "shared"));
if (invalid) process.exitCode = 1;
