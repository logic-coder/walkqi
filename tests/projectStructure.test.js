const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const miniprogramRoot = path.join(root, "miniprogram");

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(fullPath) : [fullPath];
  });
}

test("project no longer ships unused quickstart template code", () => {
  const removedPaths = [
    "cloudfunctions/quickstartFunctions",
    "miniprogram/components/cloudTipModal",
    "miniprogram/pages/example",
    "miniprogram/envList.js",
  ];

  for (const relativePath of removedPaths) {
    assert.equal(exists(relativePath), false, `${relativePath} should be removed`);
  }
});

test("app config references only product pages and product-named tab icons", () => {
  const appConfig = readJson("miniprogram/app.json");
  const projectConfig = readJson("project.config.json");
  assert.deepEqual(appConfig.pages, [
    "pages/index/index",
    "pages/logs/logs",
    "pages/realm/realm",
    "pages/share/share",
    "pages/settings/settings",
  ]);

  const tabIconText = JSON.stringify(appConfig.tabBar.list);
  assert.equal(projectConfig.appid, "touristappid", "repository should ship a placeholder AppID");
  assert.equal(require("../miniprogram/config").env, "", "repository should not ship a cloud environment ID");
  assert.doesNotMatch(tabIconText, /examples|goods|business|usercenter/);
  assert.doesNotMatch(JSON.stringify(projectConfig.condition || {}), /databaseGuide|quickstart|example/);

  for (const pagePath of appConfig.pages) {
    const pageDir = path.join(miniprogramRoot, pagePath);
    for (const ext of [".js", ".json", ".wxml", ".wxss"]) {
      assert.equal(fs.existsSync(`${pageDir}${ext}`), true, `${pagePath}${ext} should exist`);
    }
  }
});

test("all bundled images are referenced by the current app config or page code", () => {
  const imageFiles = listFiles(path.join(miniprogramRoot, "images"));
  const searchableFiles = listFiles(miniprogramRoot)
    .filter((file) => /\.(js|json|wxml|wxss)$/.test(file))
    .map((file) => fs.readFileSync(file, "utf8"))
    .join("\n");

  for (const imageFile of imageFiles) {
    const relative = path.relative(miniprogramRoot, imageFile).replace(/\\/g, "/");
    assert.match(searchableFiles, new RegExp(relative.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), `${relative} is unused`);
  }
});
