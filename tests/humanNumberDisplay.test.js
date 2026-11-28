const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const display = require("../miniprogram/utils/cultivation");

function read(...parts) {
  return fs.readFileSync(path.join(__dirname, "..", ...parts), "utf8");
}

test("friendly number display uses Chinese ten-thousand units for large values", () => {
  assert.equal(typeof display.formatFriendlyNumber, "function");
  assert.equal(display.formatFriendlyNumber(9999), "9999");
  assert.equal(display.formatFriendlyNumber(9999.9), "9999");
  assert.equal(display.formatFriendlyNumber(10000), "一万");
  assert.equal(display.formatFriendlyNumber(10600), "1.1万");
  assert.equal(display.formatFriendlyNumber(20000), "两万");
  assert.equal(display.formatFriendlyNumber(123456), "12.3万");
  assert.equal(display.formatFriendlyNumber(1000000), "100万");
});

test("front-end large number surfaces use display fields instead of raw values", () => {
  const indexJs = read("miniprogram", "pages", "index", "index.js");
  const logsJs = read("miniprogram", "pages", "logs", "logs.js");
  const logsWxml = read("miniprogram", "pages", "logs", "logs.wxml");
  const realmJs = read("miniprogram", "pages", "realm", "realm.js");
  const realmWxml = read("miniprogram", "pages", "realm", "realm.wxml");
  const shareJs = read("miniprogram", "pages", "share", "share.js");
  const shareWxml = read("miniprogram", "pages", "share", "share.wxml");
  const shareCardJs = read("miniprogram", "utils", "shareCard.js");

  assert.match(indexJs, /formatFriendlyNumber/);
  assert.match(logsJs, /displayRawSteps/);
  assert.match(logsJs, /displayQiGained/);
  assert.match(realmJs, /totalQiDisplay/);
  assert.match(realmJs, /remainingQiDisplay/);
  assert.match(realmJs, /displayMinQi/);
  assert.match(shareJs, /rawStepsDisplay/);
  assert.match(logsWxml, /\{\{item\.displayRawSteps\}\}/);
  assert.match(logsWxml, /\{\{item\.displayQiGained\}\}/);
  assert.match(realmWxml, /\{\{totalQiDisplay\}\}/);
  assert.match(realmWxml, /\{\{remainingQiDisplay\}\}/);
  assert.match(realmWxml, /\{\{item\.displayMinQi\}\}/);
  assert.match(shareCardJs, /card\.rawStepsDisplay/);
  assert.doesNotMatch(logsWxml, /\{\{item\.rawSteps\}\}/);
  assert.doesNotMatch(logsWxml, /\{\{item\.qiGained\}\}/);
  assert.doesNotMatch(realmWxml, /\{\{totalQi\}\}/);
  assert.doesNotMatch(realmWxml, /\{\{remainingQi\}\}/);
  assert.doesNotMatch(realmWxml, /\{\{item\.minQi\}\}/);
  assert.doesNotMatch(shareWxml, /\{\{card\.rawSteps\}\}/);
});
