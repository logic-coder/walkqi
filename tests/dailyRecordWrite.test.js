const test = require("node:test");
const assert = require("node:assert/strict");

const writer = require("../cloudfunctions/cultivateToday/dailyRecordWrite");

test("daily record write uses set when encounter object replaces a legacy null field", () => {
  assert.equal(
    writer.shouldSetDailyRecord({ encounter: null }, { encounter: { id: "tree_shadow_scroll", fragments: 1 } }),
    true,
  );
});

test("daily record set data strips immutable document id", () => {
  const result = writer.buildDailyRecordSetData({
    _id: "openid_2026-05-23",
    openid: "openid",
    encounter: { id: "tree_shadow_scroll" },
  });

  assert.deepEqual(result, {
    openid: "openid",
    encounter: { id: "tree_shadow_scroll" },
  });
});

test("daily record update remains safe when encounter shape is unchanged", () => {
  assert.equal(writer.shouldSetDailyRecord({ encounter: null }, { encounter: null }), false);
  assert.equal(writer.shouldSetDailyRecord({}, { encounter: null }), false);
  assert.equal(
    writer.shouldSetDailyRecord(
      { encounter: { id: "clear_wind", fragments: 0 } },
      { encounter: { id: "clear_wind", fragments: 0 } },
    ),
    false,
  );
});
