# 走路涨修为

一款以修仙叙事包装的运动习惯养成小程序。每天走路，打开小程序把步数炼化为修为，一步步突破境界。

## 产品特色

- 🏃 **步数炼化** — 授权微信运动，一键将今日步数转化为修为灵气
- ⚡ **境界成长** — 炼气、筑基、结丹……一步步突破大境界
- 📜 **功法系统** — 连续修行 7 日修成普通功法，偶获稀缺功法残页
- 🏷️ **称号收集** — 连续修行解锁专属称号，展示修行成就
- 📸 **分享卡片** — 生成今日修行卡，分享给好友或朋友圈

## 功能列表

- 微信运动授权与步数同步
- 步数按规则炼化为灵气（每日上限 20000 步）
- 境界进度与突破展示
- 连续修行天数记录
- 7 日功法轮换与稀缺功法参悟
- 奇遇事件与功法残页收集
- 称号展示与切换
- 今日修行卡分享（好友/朋友圈）

## 技术栈

- 微信小程序原生开发
- 云开发 CloudBase（云函数 + 云数据库）
- 无后端服务器，全部基于云开发

## 本地开发

1. 用微信开发者工具打开本项目
2. 开通云开发环境，将环境 ID 写入 `miniprogram/config.local.js`（不提交 git）：
   ```js
   module.exports = { env: "你的云开发环境ID" };
   ```
3. 上传并部署云函数（选择"云端安装依赖"）：
   - `getProfile`、`syncWeRunData`、`cultivateToday`
   - `getRecentLogs`、`updateProfilePreference`
4. 真机预览测试微信运动授权和步数同步

## 云数据库集合

云函数会自动创建以下集合，若未自动创建请手动在云开发控制台创建：

- `users` — 用户资料与修行进度
- `daily_steps` — 每日步数记录
- `cultivation_logs` — 修行日志

## 维护记录

每次修复或调整功能，需更新 `docs/maintenance-log.md`，至少包括：
问题/需求、改动内容、用户可见行为、验证结果、是否需要重新部署云函数。

---

# WalkQi — Cultivation Through Walking

A WeChat Mini Program that turns your daily steps into a cultivation journey. Walk during the day, open the app to "refine" your steps into Qi, and break through realms level by level.

## Highlights

- 🏃 **Step Refining** — Authorize WeRun, one tap to convert today's steps into cultivation Qi
- ⚡ **Realm Progression** — Qi Refining, Foundation Establishment, Core Formation… break through major realms
- 📜 **Technique System** — Complete a 7-day technique cycle, collect rare technique fragments
- 🏷️ **Title Collection** — Unlock exclusive titles by consecutive cultivation days
- 📸 **Share Cards** — Generate a daily cultivation card to share with friends or Moments

## Features

- WeRun authorization & step sync
- Steps refined into Qi (capped at 20,000 steps/day)
- Realm progress bar & breakthrough animation
- Consecutive cultivation day tracking
- 7-day rotating techniques & rare technique synthesis
- Random encounter events & fragment collection
- Title display & switching
- Daily cultivation card sharing (friends & Moments)

## Tech Stack

- WeChat Mini Program (native)
- CloudBase (cloud functions + cloud database)
- No backend server — fully cloud-based

## Local Development

1. Open this project in WeChat DevTools
2. Enable CloudBase, write your env ID into `miniprogram/config.local.js` (not committed to git):
   ```js
   module.exports = { env: "your-cloud-env-id" };
   ```
3. Upload and deploy cloud functions (select "install dependencies in cloud"):
   - `getProfile`, `syncWeRunData`, `cultivateToday`
   - `getRecentLogs`, `updateProfilePreference`
4. Preview on a real device to test WeRun authorization and step sync

## Cloud Database Collections

Cloud functions auto-create these collections. If auto-creation fails, create them manually in the CloudBase console:

- `users` — user profile & cultivation progress
- `daily_steps` — daily step records
- `cultivation_logs` — cultivation history

## Maintenance

All fixes and feature changes should be logged in `docs/maintenance-log.md`, including:
issue/requirement, changes made, user-visible behavior, verification result, and whether cloud function redeployment is needed.
