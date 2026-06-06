# 奇遇 v1 详细设计

日期：2026-05-19

## 目标

奇遇 v1 的目标不是增加游戏复杂度，而是验证一个更小的问题：

> 用户在完成步数炼化后，是否会因为一条轻量、随机但可解释的修行反馈，更愿意明天再打开。

奇遇 v1 不做装备、道具、抽卡、战斗、广告奖励、宗门、排行榜。它只作为每日炼化后的叙事反馈层。

## 当前项目边界

现有核心链路：

```text
首页点击“同步微信步数并炼化”
-> wx.getWeRunData 获取微信运动 cloudID
-> syncWeRunData 解析今日步数
-> cultivateToday 做每日累计差额结算
-> 更新 users / daily_steps / cultivation_logs
-> 首页展示步数、灵气、境界、连续天数
```

现有数据约束：

- 用户身份来自云函数 `cloud.getWXContext().OPENID`。
- 每日记录主键是 `openid_YYYY-MM-DD`。
- 每天可以多次同步，但只按累计差额增加核心灵气。
- 超过 20000 步后，核心灵气封顶。

奇遇 v1 必须服从这些约束，不能绕过 `cultivateToday` 在前端自行发奖励。

## 推荐方案

### 方案选择

推荐：**文案型奇遇，不增加核心灵气。**

不推荐明天做“奇遇加灵气”：

- 会破坏当前 `calcQi` 公式的可解释性。
- 会让用户把随机奖励当成成长主要来源。
- 会增加作弊和公平性处理成本。
- 会让小程序更像游戏系统，增加后续审核和产品复杂度。

明天的 v1 只做：

- 今日是否触发奇遇。
- 奇遇标题。
- 奇遇文案。
- 奇遇稀有度。
- 奇遇是否可展示在分享卡。

不做：

- 奇遇增加 `totalQi`。
- 奇遇道具。
- 奇遇背包。
- 奇遇图鉴。
- 看广告触发奇遇。
- 手动刷新奇遇。

## 触发时机

只在 `cultivateToday` 云函数中判断。

触发条件：

```text
1. 用户今天存在有效炼化行为
2. 本次调用 rawSteps >= 1000
3. 今天还没有生成过奇遇
4. 本次不是步数回落
5. 本次不是纯重复点击
```

解释：

- 第一次炼化可以触发。
- 当天后续步数增加并补差额时，如果今天还没触发过，也可以触发。
- 当天已经触发过奇遇，再次点击不重新抽。
- 步数不变或步数回落，不触发新奇遇。

## 触发概率

按当天 `validSteps` 分段，而不是按原始步数。

| 有效步数 | 触发概率 |
|---:|---:|
| 0 - 999 | 0% |
| 1000 - 3999 | 12% |
| 4000 - 7999 | 22% |
| 8000 - 11999 | 32% |
| 12000 - 20000 | 40% |

超过 20000 步仍按 20000 步计算，概率最高 40%。

理由：

- 1000 步以下不给奇遇，避免用户用极低步数刷反馈。
- 高步数提高概率，但不保证必出，保持轻量惊喜。
- 最高 40%，避免奇遇变成每日必出任务。
- 不按超过 20000 的步数继续提高概率，保持封顶规则一致。

## 随机算法

奇遇结果必须由云函数计算，不能由前端计算。

推荐使用确定性随机：

```text
seed = openid + date + validSteps + "encounter-v1"
random = hash(seed) 映射到 0 - 9999
```

判断：

```text
threshold = 概率 * 10000
random < threshold 则触发
```

原因：

- 同一个用户、同一天、同一个有效步数，结果稳定。
- 用户重复点击不会反复刷新随机结果。
- 云函数日志可复现结果，便于排查。
- 不依赖前端状态，减少作弊面。

注意：

- 如果用户上午 3000 步未触发，下午 8000 步再次炼化，可以按新的 `validSteps` 再判断一次。
- 一旦触发，今天记录中写入 `encounter`，后续不再重算。
- 如果未触发，可以不写 `encounter`，也可以写 `encounterCheckedSteps`。推荐写 `encounterCheckedSteps`，避免同一有效步数重复检查。

## 奇遇池

v1 只需要 12 条，分 3 个稀有度。

### common

权重：70

```js
[
  {
    id: "morning_breath",
    title: "晨息入体",
    text: "行至半途，胸中浊气渐散，今日修行更稳了一分。"
  },
  {
    id: "stone_path",
    title: "石径留痕",
    text: "脚下石径微湿，你回望来路，发现每一步都清晰可见。"
  },
  {
    id: "quiet_mind",
    title: "心湖微澜",
    text: "一阵清风拂过，心绪暂歇，灵台比昨日明净些许。"
  },
  {
    id: "old_tree",
    title: "古树听风",
    text: "路旁古树枝叶轻响，像是在提醒你，慢走亦是修行。"
  },
  {
    id: "clear_spring",
    title: "清泉照影",
    text: "你在泉边停步片刻，水中倒影比出门时更有精神。"
  },
  {
    id: "plain_food",
    title: "粗茶淡饭",
    text: "归途中一碗热茶入腹，今日疲意消去大半。"
  }
]
```

### rare

权重：25

```js
[
  {
    id: "cloud_gap",
    title: "云隙见光",
    text: "云层忽然开了一线，光落在前路，你心中有了继续走下去的念头。"
  },
  {
    id: "jade_echo",
    title: "玉佩轻鸣",
    text: "腰间玉佩无风自鸣，似乎记下了你今日的坚持。"
  },
  {
    id: "traveler_hint",
    title: "旅人指路",
    text: "陌生旅人与你擦肩而过，只留一句：路远者，不争一时。"
  },
  {
    id: "lamp_shadow",
    title: "灯影悟步",
    text: "夜色将近，灯影随步而动，你忽然明白节奏比速度更重要。"
  }
]
```

### epic

权重：5

```js
[
  {
    id: "crane_overhead",
    title: "白鹤过顶",
    text: "白鹤自云间掠过，你驻足片刻，只觉今日行路没有白费。"
  },
  {
    id: "hidden_bell",
    title: "远山钟声",
    text: "远处钟声传来，声声不急，却让你把今日修行记得更深。"
  }
]
```

## 数据模型

### daily_steps 增加字段

```js
{
  encounter: {
    id: "cloud_gap",
    title: "云隙见光",
    text: "云层忽然开了一线，光落在前路，你心中有了继续走下去的念头。",
    rarity: "rare",
    triggeredAtSteps: 8231,
    triggeredAt: Date
  },
  encounterCheckedSteps: 8231
}
```

字段说明：

- `encounter`：今天已触发的奇遇。存在后不再重抽。
- `encounterCheckedSteps`：今天上一次进行奇遇判断的有效步数。
- `triggeredAtSteps`：触发时对应的有效步数，不记录超过 20000 的额外步数。

### cultivation_logs 增加字段

```js
{
  encounterTriggered: true,
  encounterId: "cloud_gap",
  encounterRarity: "rare"
}
```

如果未触发：

```js
{
  encounterTriggered: false
}
```

用途：

- 后续可以统计奇遇触发率。
- 可以排查用户反馈“为什么没有奇遇”。

## 云函数设计

### 修改 cultivateToday

新增纯函数：

```js
function getEncounterChance(validSteps) {}
function hashToInt(input) {}
function pickEncounter(openid, date, validSteps) {}
function maybeCreateEncounter({ openid, date, validSteps, existingRecord }) {}
```

要求：

- 所有奇遇判断在云函数中完成。
- 已有 `existingRecord.encounter` 时直接返回原奇遇。
- `validSteps <= existingRecord.encounterCheckedSteps` 时不重复判断。
- 步数回落时不触发。
- 只写入 `daily_steps.encounter`，不修改 `users.totalQi`。

### 修改 getProfile

返回 `todayRecord.encounter` 即可。当前 `getProfile` 已返回 `todayRecord`，如果前端直接从 `todayRecord` 读取，可能无需额外字段。

### 修改 getRecentLogs

v1 可不改。

如果记录页要显示奇遇标题，再返回：

```js
encounterTitle: item.encounter ? item.encounter.title : ""
```

明天建议先不改记录页，避免页面信息过密。

## 前端设计

### 首页

在境界卡和按钮区之间增加奇遇展示区。

展示条件：

```text
todayRecord.encounter 存在
```

展示内容：

```text
今日奇遇
云隙见光
云层忽然开了一线，光落在前路，你心中有了继续走下去的念头。
```

没有奇遇时：

- 不显示空卡片。
- 不显示“今日暂无奇遇”。

理由：

- 空状态会让用户觉得“没抽到”，强化随机挫败。
- v1 是惊喜反馈，不是每日任务。

### 同步后反馈

如果本次触发奇遇：

```text
Toast: 触发奇遇
```

首页展示奇遇卡。

如果未触发：

- 保持现有 `新增炼化 / 修为不变 / 已达上限` 逻辑。
- 不额外提示“未触发奇遇”。

### 分享卡

v1 可以把奇遇加到分享卡底部：

```text
今日奇遇：云隙见光
```

如果没有奇遇，不显示该行。

## 作弊预防

### 风险 1：重复点击刷奇遇

处理：

- `encounter` 一旦写入 `daily_steps`，当天不再重抽。
- `encounterCheckedSteps` 记录已检查的有效步数。
- 同一个有效步数重复点击不重新判断。

### 风险 2：前端伪造奇遇

处理：

- 奇遇只由云函数生成。
- 前端只展示云函数返回的 `todayRecord.encounter`。
- 前端传入的任何 encounter 字段都忽略。

### 风险 3：伪造高步数提高概率

现有项目的步数来自 `wx.getWeRunData` + 云函数解析 `cloudID`，前端只把云函数返回的 `rawSteps` 传给 `cultivateToday`。

明天不新增前端可控奖励字段。

仍需注意：

- `cultivateToday` 当前接收 `rawSteps` 参数。更严格的长期方案是把步数读取和炼化合并到同一个云函数，避免前端夹带 rawSteps。
- 但明天做奇遇 v1 时，不建议顺手重构这条链路；可以在文档中记录为后续安全优化。

### 风险 4：超过 20000 步刷概率

处理：

- 概率只看 `validSteps = min(rawSteps, 20000)`。
- 20000 以上不增加触发概率。

### 风险 5：跨天时区问题

处理：

- 沿用现有 `formatChinaDate()`，按中国时区日期生成 `date`。
- 奇遇和炼化使用同一个 `date`，不单独计算日期。

## 数值公平性

### 公平性原则

1. 核心成长只由步数公式决定。
2. 奇遇不增加核心灵气。
3. 高步数只提高触发概率，不保证一定触发。
4. 超过 20000 步不继续提高收益。
5. 同一天只保留一次奇遇。

### 为什么不加灵气

如果奇遇加灵气，会出现三个问题：

- 同样步数的用户，因为随机结果不同，境界进度不同。
- 用户可能为了刷奇遇反复点击。
- 后续需要补偿机制、保底机制、概率公示，超出 MVP。

v1 用文案奇遇可以保留惊喜感，同时不影响数值公平。

### 如果后续一定要加数值

建议等 7 天内测后再考虑，并且只加“非核心数值”：

```text
灵感值、见闻值、今日心境
```

不直接加 `totalQi`。

如果要加 `totalQi`，必须满足：

- 每日奇遇灵气上限不超过当天基础炼化的 3%。
- 单日最高不超过 100 灵气。
- 奇遇奖励写入日志。
- 分享卡显示“奇遇奖励”。
- 设置页补充随机规则说明。

当前不建议明天做。

## 对项目的影响

### 正向影响

- 增加完成炼化后的情绪反馈。
- 给分享卡增加一句可传播的文本。
- 不破坏现有步数、境界、连续天数主循环。
- 可以在 7 天内测中观察用户是否提到奇遇。

### 负向影响

- 增加 `cultivateToday` 云函数复杂度。
- 增加一个需要测试的随机分支。
- 如果文案过多或过玄，会让产品更像游戏，需要克制。

### 复杂度控制

明天只允许改：

- `cloudfunctions/cultivateToday/index.js`
- `miniprogram/pages/index/index.js`
- `miniprogram/pages/index/index.wxml`
- `miniprogram/pages/index/index.wxss`
- `miniprogram/pages/share/share.js`
- `miniprogram/pages/share/share.wxml`
- `miniprogram/pages/share/share.wxss`
- `docs/maintenance-log.md`

不新增页面。
不新增云函数。
不新增集合。
不改境界表。
不改 `calcQi`。

## 明天开发任务

### 任务 1：实现云函数奇遇纯函数

文件：

- `cloudfunctions/cultivateToday/index.js`

新增：

- `ENCOUNTERS`
- `getEncounterChance(validSteps)`
- `hashToInt(input)`
- `pickWeightedEncounter(seed)`
- `maybeCreateEncounter(params)`

验收：

- 0 - 999 步概率为 0。
- 1000、4000、8000、12000、20000 步分别落入正确概率段。
- 同一 `openid + date + validSteps` 结果稳定。

### 任务 2：接入首次炼化

文件：

- `cloudfunctions/cultivateToday/index.js`

逻辑：

- 首次创建 `todayRecord` 前计算奇遇。
- 如果触发，把 `encounter` 和 `encounterCheckedSteps` 写入 `daily_steps`。
- `cultivation_logs` 写入 `encounterTriggered` 等字段。

验收：

- 首次炼化可能触发奇遇。
- 未触发时不影响现有炼化。
- `totalQi` 只等于基础炼化灵气，不被奇遇改变。

### 任务 3：接入当日累计差额炼化

文件：

- `cloudfunctions/cultivateToday/index.js`

逻辑：

- 已有 `encounter` 时直接返回。
- 没有 `encounter` 且 `validSteps > encounterCheckedSteps` 时再判断。
- 步数回落、重复点击不判断。

验收：

- 当天重复点击不能刷新奇遇。
- 当天步数增加后，如果之前没触发，可以再按新有效步数判断一次。
- 当天触发后不再变化。

### 任务 4：首页展示奇遇

文件：

- `miniprogram/pages/index/index.js`
- `miniprogram/pages/index/index.wxml`
- `miniprogram/pages/index/index.wxss`

逻辑：

- `data` 增加 `encounter: null`。
- `applyProfile` 从 `todayRecord.encounter` 读取。
- WXML 在境界卡和按钮区之间展示奇遇卡。
- 没有奇遇时不占位。

验收：

- 有奇遇时展示标题和文案。
- 无奇遇时页面不出现空白卡。
- 小屏幕不挤压按钮区。

### 任务 5：分享卡展示奇遇

文件：

- `miniprogram/pages/index/index.js`
- `miniprogram/pages/share/share.js`
- `miniprogram/pages/share/share.wxml`
- `miniprogram/pages/share/share.wxss`

逻辑：

- `saveShareSnapshot` 增加 `encounter`。
- 分享卡有奇遇时显示“今日奇遇：xxx”。
- 没有奇遇时不显示。

验收：

- 触发奇遇后，分享卡展示奇遇标题。
- 未触发奇遇时，分享卡保持当前布局。

### 任务 6：测试和文档

测试：

- `node --check cloudfunctions/cultivateToday/index.js`
- `node --check miniprogram/pages/index/index.js`
- `node --check miniprogram/pages/share/share.js`
- JSON 解析检查。
- WXML `view` 标签数量检查。
- 手工构造纯函数输入验证概率分段。

文档：

- 更新 `docs/maintenance-log.md`。
- 记录是否需要重新部署云函数。

部署：

- 需要重新部署 `cultivateToday`。
- 小程序端需要重新编译预览。

## 内测观察指标

上线奇遇后，7 天内只观察：

- 用户是否注意到奇遇。
- 用户是否截图分享奇遇。
- 用户是否因为没触发奇遇而困惑。
- 用户是否问“奇遇有什么用”。
- 奇遇是否干扰用户理解核心步数炼化。

如果用户主要问“为什么我没触发”“怎么刷奇遇”，说明奇遇设计过重，需要降低存在感或改成固定每日文案。

## 停止条件

出现以下情况，不继续扩展奇遇：

- 用户不关心奇遇，只关心步数和境界。
- 用户误以为奇遇会影响境界，造成困惑。
- 奇遇导致代码复杂度明显上升。
- 开始想做奇遇图鉴、道具、战斗、抽卡。
- 影响明天主流程真机稳定性测试。

## 2026-05-20 产品化修订：残页为主的轻奖励奇遇

本节替代此前“文案型奇遇，不增加核心灵气”的实现边界。

奇遇仍然不是复杂玩法系统，而是每日行走后的反馈层。它服务于两个目标：

- 给每日炼化增加一点变化。
- 为稀缺功法提供长期收集目标。

### 触发规则

- 每日最多触发 1 次奇遇。
- 有效步数低于 `1000` 不触发。
- 奇遇结果只由云函数计算，前端只展示。
- 同一天已经触发奇遇后，再次点击不能刷新。

概率分段：

| 有效步数 | 触发概率 |
| ---: | ---: |
| 1000 - 5999 | 15% |
| 6000 - 11999 | 25% |
| 12000 - 19999 | 35% |
| 20000 | 40% |

### 奖励规则

奇遇以残页为主，少量固定灵气为辅：

- 普通奇遇：只给文案反馈。
- 稀有奇遇：获得 `1` 张功法残页。
- 大奇遇：获得 `1` 张功法残页 + `100` 固定灵气。

奇遇灵气单独记为 `encounterQi`，不能混入基础炼化。

### 现有奇遇池

```js
[
  {
    id: "tree_shadow_scroll",
    rarity: "rare",
    title: "树影残卷",
    text: "今日行至树影深处，拾得一页残卷。",
    fragments: 1,
    qi: 0
  },
  {
    id: "clear_wind",
    rarity: "common",
    title: "清风入怀",
    text: "清风入怀，心息微定，今日修行更进一步。",
    fragments: 0,
    qi: 0
  },
  {
    id: "stone_path",
    rarity: "common",
    title: "石径留痕",
    text: "脚下石径微湿，一步一息，心神渐定。",
    fragments: 0,
    qi: 0
  },
  {
    id: "distant_bell",
    rarity: "major",
    title: "远山钟声",
    text: "远山钟声入耳，胸中灵息流转，兼得一页残卷。",
    fragments: 1,
    qi: 100
  }
]
```

### 防刷规则

- 前端传入的任何奇遇字段都忽略。
- `daily_steps.encounter` 已存在时直接返回原奇遇。
- `encounterCheckedSteps` 记录已检查过的有效步数。
- 同一有效步数不能反复检查奇遇。
- 残页、称号、奇遇灵气都写入日志，便于排查。

需要重新部署：

```text
cloudfunctions/cultivateToday
cloudfunctions/getProfile
cloudfunctions/getRecentLogs
```
