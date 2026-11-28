const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");

function read(...parts) {
  return fs.readFileSync(path.join(root, ...parts), "utf8");
}

test("cultivateToday creates the collections its settlement writes to", () => {
  const source = read("cloudfunctions", "cultivateToday", "index.js");

  // 新版结算写 cultivation_checkpoints。集合不存在时事务里的读取会直接抛错，
  // 整次炼化失败，所以必须在 runTransaction 之前确保集合已建。
  assert.match(source, /cultivation_checkpoints/);
  assert.match(source, /REQUIRED_COLLECTIONS/);
  assert.match(source, /createCollection/);
  assert.match(source, /await ensureCollections\(\)/);
  assert.match(source, /ensureCollections\(\)[\s\S]*?runTransaction/);
});

test("every changed cloud function is listed in the deploy script", () => {
  const script = read("uploadCloudFunction.sh");
  const deployed = new Set(script.match(/--n\s+([\w-]+)/g).map((match) => match.replace(/--n\s+/, "")));

  const functionsDir = path.join(root, "cloudfunctions");
  const present = fs.readdirSync(functionsDir).filter((name) => fs.statSync(path.join(functionsDir, name)).isDirectory());

  // 部署脚本与 cloudfunctions 目录必须一致，漏一个就会新旧版本混跑。
  assert.deepEqual(present.filter((name) => !deployed.has(name)), [], "有云函数没有加入部署脚本");
  assert.deepEqual([...deployed].filter((name) => !present.includes(name)), [], "部署脚本里有不存在的云函数");
});
