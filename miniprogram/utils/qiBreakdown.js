const QI_COMPONENTS = [
  ["baseQi", "基础"],
  ["rareBonusQi", "功法加成"],
  ["normalTechniqueRewardQi", "修成奖励"],
  ["smallCycleRewardQi", "小周天"],
  ["encounterQi", "奇遇"],
];

function buildQiBreakdown(record = {}) {
  // 旧记录缺少基础灵气时，不从总额反推奖励来源。
  if (record.baseQi == null) return [];
  const total = Number(record.qiGained);
  const components = QI_COMPONENTS.map(([key, label]) => ({
    key,
    label,
    value: Number(record[key] == null ? 0 : record[key]),
  }));
  if (!Number.isSafeInteger(total) || total <= 0
    || components.some(({ value }) => !Number.isSafeInteger(value) || value < 0)
    || components.reduce((sum, { value }) => sum + value, 0) !== total) {
    return [];
  }
  return components.filter(({ value }) => value > 0);
}

module.exports = { buildQiBreakdown };
