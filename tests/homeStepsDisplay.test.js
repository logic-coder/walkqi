const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

test("home hero shows steps as the primary number without a duplicate small valid-step line", () => {
  const wxml = read("miniprogram", "pages", "index", "index.wxml");
  const wxss = read("miniprogram", "pages", "index", "index.wxss");

  assert.match(wxml, /今日步数/);
  assert.doesNotMatch(wxml, /今日有效步数/);
  assert.match(wxml, /<view wx:else class="steps-value">\{\{validStepsDisplay\}\}<\/view>/);
  assert.match(wxml, /wx:if="\{\{stepsPending\}\}" class="steps-value steps-value--pending">待同步/);
  assert.doesNotMatch(wxml, /<view class="steps-value">\{\{rawSteps\}\}<\/view>/);
  assert.doesNotMatch(wxml, /steps-sub/);
  assert.doesNotMatch(wxml, /有效 \{\{validSteps\}\} 步/);
  assert.doesNotMatch(wxss, /\.steps-sub/);
});
