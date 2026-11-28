const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.join(__dirname, "..");
const functionsDir = path.join(root, "cloudfunctions");

test("cloud function shared copies match the source under shared/", () => {
  // --check 只比对 targets 里列出的模块，所以下面还有一条独立的引用存在性检查。
  execFileSync(process.execPath, [path.join(root, "scripts", "build-cloud-shared.js"), "--check"], {
    cwd: root,
    stdio: "ignore",
  });
});

test("every cloud function shared require resolves to a real file", () => {
  const missing = [];
  for (const name of fs.readdirSync(functionsDir)) {
    const dir = path.join(functionsDir, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const file of fs.readdirSync(dir).filter((item) => item.endsWith(".js"))) {
      const source = fs.readFileSync(path.join(dir, file), "utf8");
      for (const match of source.matchAll(/require\("\.\/shared\/([\w-]+)"\)/g)) {
        if (!fs.existsSync(path.join(dir, "shared", `${match[1]}.js`))) {
          missing.push(`${name}/${file} -> shared/${match[1]}.js`);
        }
      }
    }
  }
  assert.deepEqual(missing, [], "云函数引用了没有复制过去的 shared 模块");
});

test("copied shared modules only require siblings that were copied with them", () => {
  // 只查 require("./shared/x") 不够：shared 模块之间还会 require("./x")，
  // 目标清单漏写一个，部署后同样在运行时炸。
  const missing = [];
  for (const name of fs.readdirSync(functionsDir)) {
    const sharedDir = path.join(functionsDir, name, "shared");
    if (!fs.existsSync(sharedDir)) continue;
    for (const file of fs.readdirSync(sharedDir).filter((item) => item.endsWith(".js"))) {
      const source = fs.readFileSync(path.join(sharedDir, file), "utf8");
      for (const match of source.matchAll(/require\("\.\/([\w-]+)"\)/g)) {
        if (!fs.existsSync(path.join(sharedDir, `${match[1]}.js`))) {
          missing.push(`${name}/shared/${file} -> ${match[1]}.js`);
        }
      }
    }
  }
  assert.deepEqual(missing, [], "共享模块依赖了没有一起复制的兄弟模块");
});
