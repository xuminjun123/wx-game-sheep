# Tasks

- [x] Task 1: 扩展类型定义 (`types.ts`)
  - [x] SubTask 1.1: 新增 `ChallengeMode` 枚举 (`'none' | 'timed' | 'stepped'`)
  - [x] SubTask 1.2: 新增 `IChallengeState` 接口（含 `mode`、`timeRemaining`、`stepsRemaining`、`isFrozen`、`freezeEndAt`）
  - [x] SubTask 1.3: 新增 `IThemeConfig` 接口（含 `id`、`name`、`bgColors`、`cardColorMap`）
  - [x] SubTask 1.4: 新增 `AchievementType` 枚举（`FIRST_CLEAR`、`TRIPLE_MATCH_10`、`WIN_STREAK_3`、`SPEED_CLEAR`、`NO_PROP_CLEAR`）及 `IAchievementRecord` 接口
  - [x] SubTask 1.5: 新增 `DifficultyRecord` 接口（含 `level`、`success`、`clearTime`、`usedProps`）
  - [x] SubTask 1.6: 扩展 `ILevelConfig` 添加可选字段 `themeId?: string`、`challengeMode?: ChallengeMode`、`timeLimit?: number`、`stepLimit?: number`
  - [x] SubTask 1.7: 扩展 `PropType` 枚举新增 `HINT = 'hint'`、`FREEZE = 'freeze'`
  - [x] SubTask 1.8: 扩展 `ICard` 添加可选字段 `highlighted?: boolean`
  - [x] SubTask 1.9: 扩展 `GAME_CONFIG` 添加 `MAX_TEMP_COUNT: 3`

- [x] Task 2: 实现主题管理器 (`themeManager.ts`)
  - [x] SubTask 2.1: 创建 `ThemeManager` 类，内置 ≥3 个主题（草原、森林、星空），每个含 `id`/`name`/`bgColors`/`cardColorMap`
  - [x] SubTask 2.2: 实现 `getThemeForLevel(level: number): IThemeConfig` 方法（按 level 取模轮转）
  - [x] SubTask 2.3: 实现 `getThemeById(id: string): IThemeConfig | null` 方法

- [x] Task 3: 实现挑战管理器 (`challengeManager.ts`)
  - [x] SubTask 3.1: 创建 `ChallengeManager` 类，管理 `IChallengeState`
  - [x] SubTask 3.2: 实现 `startTimedChallenge(seconds)` — 启动倒计时，每秒回调 `onTick`
  - [x] SubTask 3.3: 实现 `startSteppedChallenge(steps)` — 初始化步数
  - [x] SubTask 3.4: 实现 `decrementStep()` — 步数扣减，返回是否归零
  - [x] SubTask 3.5: 实现 `freeze(seconds)` — 暂停倒计时 N 秒
  - [x] SubTask 3.6: 实现 `pause()`/`resume()` 用于弹窗等场景暂停
  - [x] SubTask 3.7: 实现 `stop()`/`reset()`/`getState()` 生命周期方法

- [x] Task 4: 实现成就管理器 (`achievementManager.ts`)
  - [x] SubTask 4.1: 创建 `AchievementManager` 类，启动时从 `WechatUtils.getStorage('achievements')` 加载
  - [x] SubTask 4.2: 实现 `unlock(type: AchievementType): boolean` — 首次解锁返回 true 并持久化
  - [x] SubTask 4.3: 实现 `isUnlocked(type: AchievementType): boolean` 查询方法
  - [x] SubTask 4.4: 实现 `getAll(): IAchievementRecord[]` 返回全部成就状态
  - [x] SubTask 4.5: 实现运行时计数器（`tripleMatchCount`、`winStreak`、`propsUsedThisLevel` 等）供 `GameManager` 更新

- [x] Task 5: 实现难度管理器 (`difficultyManager.ts`)
  - [x] SubTask 5.1: 创建 `DifficultyManager` 类，维护最近 5 关 `DifficultyRecord[]`
  - [x] SubTask 5.2: 实现 `addRecord(record: DifficultyRecord)` — 记录关卡表现
  - [x] SubTask 5.3: 实现 `getDifficultyFactor(): number` — 根据连胜/连败/通关速度计算因子（范围 0.6-1.4）
  - [x] SubTask 5.4: 实现 `getAdjustedConfig(level: number, baseConfig: ILevelConfig): ILevelConfig` — 基于因子调整配置参数并附加主题/挑战信息
  - [x] SubTask 5.5: 持久化记录到 `WechatUtils.setStorage('difficulty_records', ...)`

- [x] Task 6: 集成关卡生成 (`levelGenerator.ts`)
  - [x] SubTask 6.1: 导入 `ThemeManager` 和 `DifficultyManager`，`getLevelConfig` 内部调用 `difficultyManager.getAdjustedConfig` 获取最终配置
  - [x] SubTask 6.2: `generateLevel` 返回值增加 `themeId` 字段供上层读取

- [x] Task 7: 集成游戏主流程 (`gameManager.ts`)
  - [x] SubTask 7.1: 新增 `themeManager`、`challengeManager`、`achievementManager`、`difficultyManager` 私有成员
  - [x] SubTask 7.2: `startLevel` 中初始化主题、挑战、难度；重置新道具次数
  - [x] SubTask 7.3: `onCardClick` 中通知 `challengeManager.decrementStep()`，步数归零则失败
  - [x] SubTask 7.4: 胜利路径：通知 `difficultyManager.addRecord`、`achievementManager` 检查通关相关成就
  - [x] SubTask 7.5: 失败路径：通知 `difficultyManager.addRecord`、`achievementManager` 重置连胜
  - [x] SubTask 7.6: 暴露 `getTheme()`、`getChallengeState()`、`getAchievements()`、`getDifficultyFactor()` 公共方法
  - [x] SubTask 7.7: 实现 `useHint()` — 查找 3 张同类型未遮挡卡牌设置 `highlighted=true`，2 秒后恢复
  - [x] SubTask 7.8: 实现 `useFreeze()` — 调用 `challengeManager.freeze(5)`
  - [x] SubTask 7.9: `resetProps` 扩展新道具（`HINT: 2`、`FREEZE: 1`）
  - [x] SubTask 7.10: `registerCallbacks` 扩展 `onChallengeTick`、`onAchievementUnlock` 回调

- [x] Task 8: 更新 UI 渲染 (`gameScene.ts`)
  - [x] SubTask 8.1: `render()` 使用 `GameManager.getTheme().bgColors` 绘制背景渐变
  - [x] SubTask 8.2: 顶部 HUD 区域显示主题名、关卡号、剩余卡牌数
  - [x] SubTask 8.3: 限时模式 HUD 显示倒计时（秒），冻结时显示 "❄️ 冻结中 Xs"
  - [x] SubTask 8.4: 限步模式 HUD 显示剩余步数
  - [x] SubTask 8.5: 卡牌绘制支持 `highlighted` 状态（闪烁边框高亮）
  - [x] SubTask 8.6: 道具栏新增提示/冻结按钮
  - [x] SubTask 8.7: 成就通知条（顶部弹出，2 秒后消失），由 `onAchievementUnlock` 回调触发

- [x] Task 9: 更新入口文件 (`game.ts`)
  - [x] SubTask 9.1: `registerCallbacks` 增加 `onChallengeTick` 和 `onAchievementUnlock` 处理
  - [x] SubTask 9.2: `onStateChange` 中的失败弹窗文案区分 "时间用尽"/"步数用尽"/"槽位已满"

- [x] Task 10: 类型检查与构建验证
  - [x] SubTask 10.1: 运行 `npm run typecheck` 确保零错误
  - [x] SubTask 10.2: 运行 `npm run build` 确保产物正常输出

# Task Dependencies
- Task 1 无依赖（基础类型）
- Task 2-5 均依赖 Task 1
- Task 6 依赖 Task 2、Task 5
- Task 7 依赖 Task 2-6
- Task 8 依赖 Task 7
- Task 9 依赖 Task 7
- Task 10 依赖 Task 8、Task 9
