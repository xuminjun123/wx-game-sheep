# 核查清单

- [x] `types.ts` 包含所有新增枚举、接口和扩展字段，与 spec 定义一致
- [x] `themeManager.ts` 至少 3 个主题，`getThemeForLevel` 按取模轮转返回正确主题
- [x] `challengeManager.ts` 限时倒计时每秒递减，限步模式扣步，冻结暂停 5 秒，暂停/恢复逻辑正确
- [x] `achievementManager.ts` 五种成就可以解锁、持久化到 storage、重复解锁不重复记录
- [x] `difficultyManager.ts` 难度因子范围 0.6-1.4，记录持久化，配置调整正确
- [x] `levelGenerator.ts` 关卡配置经过难度调整后仍保证卡牌总数为 3 的倍数
- [x] `gameManager.ts` startLevel 正确初始化所有子系统；useHint/useFreeze 正确工作
- [x] `gameScene.ts` 使用主题背景、显示挑战 HUD、高亮卡牌、成就通知条
- [x] `game.ts` 回调扩展完整，失败弹窗文案区分三种情况
- [x] `npm run typecheck` 零错误
- [x] `npm run build` 成功输出
