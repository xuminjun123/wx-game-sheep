# 全功能增强规格文档

## Why
游戏当前只有基础的层级堆叠三消玩法、3 种道具和简单的关卡线性增长。缺乏主题变化、挑战条件、成就激励、社交展示和智能难度调节，玩家容易流失。需要在不破坏现有核心逻辑的前提下，一次补齐这五大模块。

## What Changes
- **types.ts**: 新增 `ThemeConfig`、`ChallengeConfig`、`AchievementType`/`AchievementState`、`DifficultyRecord`/`DifficultyProfile`、`ChallengeMode` 枚举和 `IChallengeState` 接口；扩展 `ILevelConfig` 加入 `themeId`/`challengeMode`/`timeLimit`/`stepLimit` 可选字段；新增 `GAME_CONFIG.MAX_TEMP_COUNT` 常量。
- **新增 themeManager.ts**: 维护主题列表（≥3 个），提供 `getThemeForLevel(level)` 和 `getThemeById(id)` 方法。
- **新增 challengeManager.ts**: 管理倒计时（`requestAnimationFrame`/`setInterval`）、步数计数、暂停/恢复，向 `GameManager` 报告超时或步数耗尽。
- **新增 achievementManager.ts**: 收集成就事件（首次通关、累计三消、连胜等），持久化到 `WechatUtils.getStorage/setStorage`，提供 `unlock(type)` 和 `getAll()` 方法。
- **新增 difficultyManager.ts**: 根据玩家最近 N 关表现（通关时间、剩余步数、失败次数）输出难度因子，在 `getLevelConfig` 基础上调整 `cardTypeCount`、`maxLayer`、`cols`、`rows` 等。
- **levelGenerator.ts**: 导入主题与难度模块，`generateLevel` 返回值携带 `theme` 信息；`getLevelConfig` 内先调用 `difficultyManager` 计算最终配置；根据 `challengeMode` 在配置中标记关卡类型。
- **gameManager.ts**: `startLevel` 初始化挑战/主题/成就/难度系统；`onCardClick` 每次点击通知挑战系统扣步数；在胜利/失败路径中同时通知成就与难度记录器；新增 `getChallengeState()`/`getTheme()`/`getAchievements()`/`useHint()`/`useFreeze()` 暴露给 UI 层；`resetProps` 增加新道具初始化。
- **gameScene.ts**: 绘制主题背景渐变色（替换硬编码）、挑战倒计时/步数 HUD、成就弹窗提示、新道具按钮（提示/冻结）。
- **game.ts**: `registerCallbacks` 增加 `onChallengeTick`、`onAchievementUnlock`、`onThemeChange` 回调。

## Impact
- Affected specs: 关卡生成、游戏状态流转、UI 渲染、道具系统、数据持久化。
- Affected code:
  - `assets/scripts/utils/types.ts` — 类型定义扩展
  - `assets/scripts/core/levelGenerator.ts` — 关卡生成集成主题与难度
  - `assets/scripts/core/gameManager.ts` — 主流程串联所有新系统
  - `assets/scripts/core/slotManager.ts` — 新增 `MAX_TEMP_COUNT` 常量引用
  - `assets/scripts/ui/gameScene.ts` — UI 绘制扩展
  - `game.ts` — 入口文件回调扩展
  - 新增 `assets/scripts/core/themeManager.ts`
  - 新增 `assets/scripts/core/challengeManager.ts`
  - 新增 `assets/scripts/core/achievementManager.ts`
  - 新增 `assets/scripts/core/difficultyManager.ts`

## ADDED Requirements

### Requirement: 多关卡主题系统
系统 SHALL 维护至少 3 个主题（草原、森林、星空），每个主题包含 `id`、`name`、`bgColors`（渐变色数组）、`cardStyle`（卡牌背景色映射），并在关卡开始时根据关卡编号自动分配。

#### Scenario: 关卡主题分配
- **WHEN** 玩家进入任意关卡
- **THEN** `GameManager.getTheme()` 返回当前关卡主题信息，`GameScene.render()` 使用主题 `bgColors` 绘制背景

#### Scenario: 主题切换
- **WHEN** 玩家从第 1 关进入第 2 关（主题不同）
- **THEN** 背景渐变色和卡牌内区颜色随主题变化

### Requirement: 限时挑战模式
系统 SHALL 在配置了 `challengeMode: 'timed'` 的关卡中启动倒计时，每秒触发 `onChallengeTick` 回调，时间归零时将游戏状态设为 `FAILED`，弹窗提示时间用尽。

#### Scenario: 限时关卡倒计时
- **WHEN** 玩家进入限时关卡
- **THEN** HUD 显示剩余秒数，每秒递减，暂停（如弹窗遮盖）时冻结计时

#### Scenario: 限时失败
- **WHEN** 倒计时归零且仍有未消除卡牌
- **THEN** `GameManager.state` 变为 `FAILED`，弹窗内容为 "时间用尽！"

### Requirement: 限步挑战模式
系统 SHALL 在配置了 `challengeMode: 'stepped'` 的关卡中限制操作步数，每次 `onCardClick` 成功扣减一步，步数归零时触发失败。

#### Scenario: 限步关卡扣步
- **WHEN** 玩家在限步关卡点击有效卡牌
- **THEN** 剩余步数减 1，HUD 实时更新

#### Scenario: 限步失败
- **WHEN** 剩余步数为 0 且场上仍有卡牌
- **THEN** `GameManager.state` 变为 `FAILED`，弹窗内容为 "步数用尽！"

### Requirement: 成就系统
系统 SHALL 提供以下可解锁成就，并通过 `WechatUtils.setStorage('achievements', ...)` 持久化：
1. `FIRST_CLEAR` — 首次通关
2. `TRIPLE_MATCH_10` — 累计三消 10 次
3. `WIN_STREAK_3` — 连续通关 3 关不失败
4. `SPEED_CLEAR` — 在 60 秒内通关
5. `NO_PROP_CLEAR` — 不使用任何道具通关

#### Scenario: 成就解锁通知
- **WHEN** 玩家达成未解锁的成就条件
- **THEN** `onAchievementUnlock` 触发，UI 顶部弹出 2 秒成就提示条

#### Scenario: 成就持久化与恢复
- **WHEN** 玩家关闭游戏后重新打开
- **THEN** 已解锁成就状态完整保留

### Requirement: 新道具 - 提示
系统 SHALL 提供"提示"道具，使用后高亮场上 3 张可点击的相同类型卡牌 2 秒，初始次数 2 次。

#### Scenario: 使用提示道具
- **WHEN** 玩家点击提示按钮且剩余次数 > 0
- **THEN** 找到 3 张同类型未遮挡卡牌，设置 `highlighted: true`，2 秒后自动恢复

### Requirement: 新道具 - 冻结
系统 SHALL 提供"冻结"道具，使用后暂停倒计时 5 秒（仅限时模式有效），初始次数 1 次。

#### Scenario: 使用冻结道具
- **WHEN** 玩家在限时关卡点击冻结按钮且剩余次数 > 0
- **THEN** 倒计时暂停 5 秒后恢复，UI 显示冻结倒计时

### Requirement: 自适应难度
系统 SHALL 维护玩家最近 5 关的 `DifficultyRecord[]`（包含 `level`、`success`、`clearTime`、`remainingSteps`、`usedProps`），据此计算难度因子（范围 0.6-1.4），在 `getLevelConfig` 基础上乘以因子调整 `cardTypeCount`/`maxLayer`/`cols`/`rows`。

#### Scenario: 连续失败降低难度
- **WHEN** 玩家连续失败 2 次
- **THEN** 难度因子降至 0.8，下一关卡牌种类和层数减少约 20%

#### Scenario: 连续快速通关提升难度
- **WHEN** 玩家连续 2 关在 30 秒内通关
- **THEN** 难度因子升至 1.2，下一关卡牌种类和层数增加约 20%

## MODIFIED Requirements

### Requirement: 关卡初始化流程
`GameManager.startLevel` 需要在现有逻辑基础上：
1. 调用 `DifficultyManager.getAdjustedConfig(level)` 获取调整后的关卡配置
2. 调用 `ThemeManager.getThemeForLevel(level)` 设置当前主题
3. 如果配置中含 `challengeMode`，初始化 `ChallengeManager`
4. 重置新道具次数

### Requirement: UI 渲染信息
`GameScene` 需要：
1. 用主题 `bgColors` 替换硬编码的 `UI_CONFIG.COLORS.BG_GRADIENT`
2. 在顶部 HUD 区域绘制主题名、挑战状态（倒计时/步数）
3. 新增提示/冻结按钮（靠近道具栏）
4. 成就通知条（屏幕顶部，2 秒后自动消失）

### Requirement: 入口回调扩展
`game.ts` 中 `registerCallbacks` 需新增 `onChallengeTick` 和 `onAchievementUnlock` 回调。

## REMOVED Requirements
无。所有现有功能保持不变。

## 非功能性约束
- 不引入新依赖，仅使用项目现有 `WechatUtils` 存储 API。
- 新增文件均放置在 `assets/scripts/core/` 目录下。
- 所有新增代码需通过 `npm run typecheck`（TypeScript 严格模式）。
- 不改变现有 `SlotManager`、`cardCoverChecker` 的公共接口。
