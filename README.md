# 走路涨修为

一款以修仙叙事包装的运动习惯养成小程序。每天走路，打开小程序把步数炼化为修为，一步步突破境界。

> 源码归档，供学习、参考和自行部署。不承诺后续更新或部署支持。本仓库不提供原小程序的云环境、凭据或用户数据。

## 产品特色

- 🏃 **步数炼化** — 授权微信运动，一键将今日步数转化为修为灵气
- ⚡ **境界成长** — 炼气、筑基、结丹……一步步突破大境界
- 📜 **功法系统** — 连续修行 7 日修成普通功法，偶获稀缺功法残页
- 🏷️ **称号收集** — 连续修行解锁专属称号，展示修行成就
- 📸 **分享卡片** — 生成今日修行卡，分享给好友或朋友圈

## 功能列表

- 微信运动授权状态查看、自动及手动同步
- 同步时按规则补录遗漏的昨日修行
- 步数按规则炼化为灵气（每日上限 20000 步）
- 境界进度与突破展示
- 连续修行天数记录
- 7 日功法轮换与稀缺功法参悟
- 奇遇事件与功法残页收集
- 称号展示与切换
- 自选词库道号与每周天机榜
- 带道号的今日修行卡，支持分享给好友、分享到朋友圈及保存图片

## 技术栈

- 微信小程序原生开发
- 云开发 CloudBase（云函数 + 云数据库）
- 无后端服务器，全部基于云开发

## 本地开发

1. 用微信开发者工具导入本项目，使用你自己的小程序 AppID。仓库中的 `project.config.json` 使用占位 AppID，不连接原小程序。
2. 为自己的小程序开通并关联云开发环境，将环境 ID 写入 `miniprogram/config.local.js`（不提交 Git）：
   ```js
   module.exports = { env: "你的云开发环境ID" };
   ```
3. 在自己的环境中部署 `uploadCloudFunction.sh` 列出的 7 个云函数，选择「云端安装依赖」。如果改过 `shared/` 下的共享源码，先执行 `node scripts/build-cloud-shared.js` 生成部署副本。
4. 核对下方集合的访问权限，再用真机测试微信运动授权、同步、昨日补录和分享。需要在海报上显示入口时，将你自己的正式小程序码放到 `miniprogram/images/miniprogram-code.png`；没有该图片时仍可生成海报。

## 云数据库集合

应用使用以下集合。若云函数未能创建，请在自己的云开发控制台创建；不要向客户端开放直接读写，通过云函数访问：

- `users` — 用户资料与修行进度
- `daily_steps` — 每日步数记录
- `cultivation_logs` — 修行日志
- `cultivation_checkpoints` — 昨日补录所需的结算快照
- `weekly_rankings` — 每周天机榜
- `analytics_events` — 事件记录

## 测试与许可

- 本地测试：`node --test "tests/**/*.test.js"`
- 检查云函数共享副本：`node scripts/build-cloud-shared.js --check`
- 许可证：[Apache 2.0](LICENSE)

## 维护记录

每次修复或调整功能，需更新 `docs/maintenance-log.md`，至少包括：
问题/需求、改动内容、用户可见行为、验证结果、是否需要重新部署云函数。

---

# WalkQi — Cultivation Through Walking

A WeChat Mini Program that turns your daily steps into a cultivation journey. Walk during the day, open the app to "refine" your steps into Qi, and break through realms level by level.

> Source archive for learning, reference, and self-hosting. Ongoing updates and deployment support are not guaranteed. The original CloudBase environment, credentials, and user data are not included.

## Highlights

- 🏃 **Step Refining** — Authorize WeRun, one tap to convert today's steps into cultivation Qi
- ⚡ **Realm Progression** — Qi Refining, Foundation Establishment, Core Formation… break through major realms
- 📜 **Technique System** — Complete a 7-day technique cycle, collect rare technique fragments
- 🏷️ **Title Collection** — Unlock exclusive titles by consecutive cultivation days
- 📸 **Share Cards** — Generate a daily cultivation card to share with friends or Moments

## Features

- WeRun permission status with automatic and manual step sync
- Recovery of missed cultivation for the previous day when eligible
- Steps refined into Qi (capped at 20,000 steps/day)
- Realm progress bar & breakthrough animation
- Consecutive cultivation day tracking
- 7-day rotating techniques & rare technique synthesis
- Random encounter events & fragment collection
- Title display & switching
- Custom aliases from a preset vocabulary and a weekly leaderboard
- Personalized daily cultivation cards for sharing or saving to the photo album

## Tech Stack

- WeChat Mini Program (native)
- CloudBase (cloud functions + cloud database)
- No backend server — fully cloud-based

## Local Development

1. Import the project into WeChat DevTools with your own Mini Program AppID. The AppID in `project.config.json` is a placeholder.
2. Set up and link your own CloudBase environment. Put its ID in `miniprogram/config.local.js` (not committed to Git):
   ```js
   module.exports = { env: "your-cloud-env-id" };
   ```
3. Deploy the seven cloud functions listed in `uploadCloudFunction.sh` with cloud-side dependency installation. After editing `shared/`, run `node scripts/build-cloud-shared.js` first.
4. Check collection permissions and test WeRun authorization, sync, recovery, and sharing on a real device. To put an entry code on posters, add your own production Mini Program code at `miniprogram/images/miniprogram-code.png`.

## Cloud Database Collections

Create any missing collections in your CloudBase console. Do not allow direct client reads or writes; access the collections through cloud functions:

- `users` — user profile & cultivation progress
- `daily_steps` — daily step records
- `cultivation_logs` — cultivation history
- `cultivation_checkpoints` — settlement snapshots for recovery
- `weekly_rankings` — weekly leaderboard
- `analytics_events` — event records

Tests: `node --test "tests/**/*.test.js"`. Shared copy check: `node scripts/build-cloud-shared.js --check`.
License: [Apache 2.0](LICENSE).

## Maintenance

All fixes and feature changes should be logged in `docs/maintenance-log.md`, including:
issue/requirement, changes made, user-visible behavior, verification result, and whether cloud function redeployment is needed.
