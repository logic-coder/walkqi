const { DAY_MS } = require("./date");
const prefixes = ["青竹", "松风", "云岫", "石径", "晨露", "清溪", "远山", "明灯", "白鹿", "玄微"].map((text, id) => ({ id: `p${id}`, text }));
const suffixes = ["道友", "行者", "修士", "步客", "同修", "问道者"].map((text, id) => ({ id: `s${id}`, text }));
function hashText(text) {
  let hash = 2166136261;
  for (const char of String(text || "")) { hash ^= char.charCodeAt(0); hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}
function resolveAlias(selection) {
  const prefix = prefixes.find((item) => item.id === selection?.prefixId);
  const suffix = suffixes.find((item) => item.id === selection?.suffixId);
  return prefix && suffix ? prefix.text + suffix.text : "";
}
function buildAnonymousAlias(openid) {
  const hash = hashText(openid);
  return prefixes[hash % prefixes.length].text + suffixes[Math.floor(hash / prefixes.length) % suffixes.length].text;
}
function identityView(user, openid) {
  return {
    alias: resolveAlias(user.aliasSelection) || user.alias || buildAnonymousAlias(openid),
    aliasSelection: resolveAlias(user.aliasSelection) ? user.aliasSelection : null,
    aliasChangeAvailableAt: Number(user.aliasChangedAt) > 0 ? Number(user.aliasChangedAt) + 7 * DAY_MS : 0,
    aliasCatalog: { prefixes, suffixes },
    profileVersion: Number(user.profileVersion) || 0,
  };
}
function changeAlias(user, selection, now) {
  const alias = resolveAlias(selection);
  if (!alias) throw Object.assign(new Error("请选择有效的道号组合"), { code: "INVALID_ALIAS" });
  if (user.aliasSelection?.prefixId === selection.prefixId && user.aliasSelection?.suffixId === selection.suffixId) return {};
  if (user.aliasChangedAt && now < Number(user.aliasChangedAt) + 7 * DAY_MS) throw Object.assign(new Error("道号每七天可修改一次"), { code: "ALIAS_COOLDOWN" });
  return { alias, aliasSelection: { prefixId: selection.prefixId, suffixId: selection.suffixId }, aliasChangedAt: now, profileVersion: (Number(user.profileVersion) || 0) + 1 };
}
module.exports = { buildAnonymousAlias, resolveAlias, identityView, changeAlias };
