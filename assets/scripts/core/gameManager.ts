import {
    ICard, GameState, CardState, PropType,
    IThemeConfig, IChallengeState, AchievementType,
    IAchievementRecord, ChallengeMode,
} from '../utils/types';
import { updateCoverStatus } from './cardCoverChecker';
import { SlotManager } from './slotManager';
import { generateLevel, getLevelConfig, shuffleUncovedCards, getDifficultyManager } from './levelGenerator';
import { WechatUtils } from '../utils/helpers';
import { ThemeManager } from './themeManager';
import { ChallengeManager } from './challengeManager';
import { AchievementManager } from './achievementManager';

/**
 * 游戏管理器 - 统一管理游戏状态、卡牌数据、道具使用
 * 作为核心业务层，不依赖任何渲染引擎 API
 */
export class GameManager {
    /** 当前游戏状态 */
    private state: GameState = GameState.INIT;
    /** 最近一次失败原因 */
    private lastFailureReason: 'slots' | 'time' | 'steps' | null = null;
    /** 当前关卡编号 */
    private currentLevel: number = 1;
    /** 场上所有卡牌 */
    private cards: ICard[] = [];
    /** 槽位管理器 */
    private slotManager: SlotManager;
    /** 道具剩余次数 */
    private props: Record<PropType, number> = {
        [PropType.SHUFFLE]: 3,
        [PropType.UNDO]: 3,
        [PropType.REMOVE]: 1,
        [PropType.HINT]: 2,
        [PropType.FREEZE]: 1,
    };
    /** 场上剩余可操作卡牌计数（MAP + TEMP 状态） */
    private activeCount: number = 0;
    /** 主题管理器 */
    private themeManager: ThemeManager;
    /** 当前关卡主题 */
    private currentTheme: IThemeConfig;
    /** 挑战管理器 */
    private challengeManager: ChallengeManager;
    /** 成就管理器 */
    private achievementManager: AchievementManager;
    /** 本关是否使用过道具 */
    private propsUsedThisLevel: boolean = false;
    /** 本关开始时间戳 */
    private levelStartTime: number = 0;
    /** 当前关卡配置（含挑战信息） */
    private currentConfig: ReturnType<typeof getLevelConfig> | null = null;
    /** 成就通知队列 */
    private achievementQueue: AchievementType[] = [];
    /** 状态变更回调 */
    private onStateChange?: (state: GameState) => void;
    /** 卡牌数据变更回调 */
    private onCardsChange?: (cards: ICard[]) => void;
    /** 槽位数据变更回调 */
    private onSlotsChange?: (slots: readonly ICard[]) => void;
    /** 挑战每秒回调 */
    private onChallengeTick?: (challengeState: IChallengeState) => void;
    /** 成就解锁回调 */
    private onAchievementUnlock?: (type: AchievementType) => void;

    constructor() {
        this.slotManager = new SlotManager();
        this.themeManager = new ThemeManager();
        this.currentTheme = this.themeManager.getDefaultTheme();
        this.challengeManager = new ChallengeManager();
        this.achievementManager = new AchievementManager();
    }

    /**
     * 注册回调函数
     * @param callbacks 回调对象
     */
    public registerCallbacks(callbacks: {
        onStateChange?: (state: GameState) => void;
        onCardsChange?: (cards: ICard[]) => void;
        onSlotsChange?: (slots: readonly ICard[]) => void;
        onChallengeTick?: (challengeState: IChallengeState) => void;
        onAchievementUnlock?: (type: AchievementType) => void;
    }): void {
        this.onStateChange = callbacks.onStateChange;
        this.onCardsChange = callbacks.onCardsChange;
        this.onSlotsChange = callbacks.onSlotsChange;
        this.onChallengeTick = callbacks.onChallengeTick;
        this.onAchievementUnlock = callbacks.onAchievementUnlock;
    }

    /**
     * 设置游戏状态并触发回调
     * @param newState 新状态
     */
    private setState(newState: GameState): void {
        this.state = newState;
        this.onStateChange?.(this.state);

        if (newState === GameState.SUCCESS) {
            WechatUtils.vibrate('heavy');
        } else if (newState === GameState.FAILED) {
            WechatUtils.vibrate('medium');
        }
    }

    /**
     * 获取当前游戏状态
     */
    public getState(): GameState {
        return this.state;
    }

    /**
     * 获取当前关卡编号
     */
    public getCurrentLevel(): number {
        return this.currentLevel;
    }

    /**
     * 获取场上所有卡牌
     */
    public getCards(): ICard[] {
        return this.cards;
    }

    /**
     * 获取槽位管理器
     */
    public getSlotManager(): SlotManager {
        return this.slotManager;
    }

    /**
     * 获取道具剩余次数
     */
    public getProps(): Record<PropType, number> {
        return { ...this.props };
    }

    /**
     * 获取当前主题配置
     * @returns 当前关卡的主题配置
     */
    public getTheme(): IThemeConfig {
        return this.currentTheme;
    }

    /**
     * 获取当前挑战状态
     * @returns 挑战状态副本
     */
    public getChallengeState(): IChallengeState {
        return this.challengeManager.getState();
    }

    /**
     * 获取所有成就记录
     * @returns 成就记录数组
     */
    public getAchievements(): IAchievementRecord[] {
        return this.achievementManager.getAll();
    }

    /**
     * 获取当前难度因子
     * @returns 难度因子
     */
    public getDifficultyFactor(): number {
        return getDifficultyManager().getDifficultyFactor();
    }

    /**
     * 获取本关开始时间
     * @returns 关卡开始时间戳
     */
    public getLevelStartTime(): number {
        return this.levelStartTime;
    }

    /**
     * 初始化并开始指定关卡
     * @param level 关卡编号，默认为 1
     */
    public startLevel(level: number = 1): void {
        this.currentLevel = level;
        this.slotManager.reset();
        this.resetProps();
        this.cards = [];
        this.propsUsedThisLevel = false;
        this.achievementManager.resetLevel();

        const config = getLevelConfig(this.currentLevel);
        this.currentConfig = config;

        this.currentTheme = config.themeId
            ? this.themeManager.getThemeById(config.themeId) ?? this.themeManager.getDefaultTheme()
            : this.themeManager.getThemeForLevel(this.currentLevel);

        this.cards = generateLevel(config);
        this.activeCount = this.cards.length;
        updateCoverStatus(this.cards);

        this.levelStartTime = Date.now();
        this.lastFailureReason = null;

        this.challengeManager.stop();
        if (config.challengeMode === ChallengeMode.TIMED && config.timeLimit) {
            this.challengeManager.startTimedChallenge(
                config.timeLimit,
                (cs) => this.onChallengeTick?.(cs),
                () => this.handleChallengeExpire('time'),
            );
        } else if (config.challengeMode === ChallengeMode.STEPPED && config.stepLimit) {
            this.challengeManager.startSteppedChallenge(
                config.stepLimit,
                () => this.handleChallengeExpire('steps'),
            );
        }

        this.setState(GameState.PLAYING);
        this.onCardsChange?.(this.cards);
        this.onSlotsChange?.(this.slotManager.getSlots());
    }

    /**
     * 处理卡牌点击事件
     * @param cardUuid 被点击卡牌的 UUID
     * @returns 点击是否有效
     */
    public onCardClick(cardUuid: string): boolean {
        if (this.state !== GameState.PLAYING) return false;

        const card = this.cards.find(c => c.uuid === cardUuid);
        if (!card) return false;

        if (card.state === CardState.MAP) {
            if (card.isCovered) return false;
        } else if (card.state !== CardState.TEMP) {
            return false;
        }

        if (this.slotManager.isFull()) {
            return false;
        }

        const challengeState = this.challengeManager.getState();
        if (challengeState.mode === ChallengeMode.STEPPED && challengeState.stepsRemaining <= 0) {
            return false;
        }

        if (card.state === CardState.MAP) {
            WechatUtils.vibrate('light');
            this.slotManager.insertCard(card);
        } else {
            WechatUtils.vibrate('light');
            this.slotManager.moveFromTempToSlot(card);
        }

        this.activeCount--;

        if (this.challengeManager.getState().mode === ChallengeMode.STEPPED) {
            this.challengeManager.decrementStep();
        }

        updateCoverStatus(this.cards);

        this.onCardsChange?.(this.cards);
        this.onSlotsChange?.(this.slotManager.getSlots());

        if (this.activeCount === 0 && this.slotManager.getSlots().length === 0) {
            this.handleSuccess();
            return true;
        }

        if (this.slotManager.isFull()) {
            this.handleFailure('slots');
            return true;
        }

        return true;
    }

    /**
     * 使用洗牌道具
     * @returns 是否使用成功
     */
    public useShuffle(): boolean {
        if (this.state !== GameState.PLAYING) return false;
        if (this.props[PropType.SHUFFLE] <= 0) return false;

        this.props[PropType.SHUFFLE]--;
        this.propsUsedThisLevel = true;
        this.achievementManager.recordPropUsed();
        shuffleUncovedCards(this.cards);
        updateCoverStatus(this.cards);

        this.onCardsChange?.(this.cards);
        return true;
    }

    /**
     * 使用撤回道具
     * @returns 是否使用成功
     */
    public useUndo(): boolean {
        if (this.state !== GameState.PLAYING) return false;
        if (this.props[PropType.UNDO] <= 0) return false;

        const undoneCard = this.slotManager.undo();
        if (!undoneCard) return false;

        this.props[PropType.UNDO]--;
        this.propsUsedThisLevel = true;
        this.achievementManager.recordPropUsed();
        updateCoverStatus(this.cards);

        this.onCardsChange?.(this.cards);
        this.onSlotsChange?.(this.slotManager.getSlots());
        return true;
    }

    /**
     * 使用移出槽位道具
     * @returns 是否使用成功
     */
    public useRemove(): boolean {
        if (this.state !== GameState.PLAYING) return false;
        if (this.props[PropType.REMOVE] <= 0) return false;

        this.props[PropType.REMOVE]--;
        this.propsUsedThisLevel = true;
        this.achievementManager.recordPropUsed();
        this.slotManager.removeLastToTemp(3);
        updateCoverStatus(this.cards);

        this.onCardsChange?.(this.cards);
        this.onSlotsChange?.(this.slotManager.getSlots());
        return true;
    }

    /**
     * 使用提示道具
     * 高亮场上 3 张同类型未遮挡卡牌 2 秒
     * @returns 是否使用成功
     */
    public useHint(): boolean {
        if (this.state !== GameState.PLAYING) return false;
        if (this.props[PropType.HINT] <= 0) return false;

        const clickable = this.cards.filter(c => c.state === CardState.MAP && !c.isCovered);

        const typeGroups = new Map<number, ICard[]>();
        for (const card of clickable) {
            if (!typeGroups.has(card.type)) typeGroups.set(card.type, []);
            typeGroups.get(card.type)!.push(card);
        }

        let targetCards: ICard[] = [];
        for (const [, group] of typeGroups) {
            if (group.length >= 3) {
                targetCards = group.slice(0, 3);
                break;
            }
        }

        if (targetCards.length === 0) return false;

        this.props[PropType.HINT]--;
        this.propsUsedThisLevel = true;
        this.achievementManager.recordPropUsed();

        targetCards.forEach(c => c.highlighted = true);
        this.onCardsChange?.(this.cards);

        setTimeout(() => {
            targetCards.forEach(c => c.highlighted = false);
            this.onCardsChange?.(this.cards);
        }, 2000);

        return true;
    }

    /**
     * 使用冻结道具
     * 暂停限时关卡倒计时 5 秒
     * @returns 是否使用成功
     */
    public useFreeze(): boolean {
        if (this.state !== GameState.PLAYING) return false;
        if (this.props[PropType.FREEZE] <= 0) return false;
        if (!this.challengeManager.isActive()) return false;

        this.props[PropType.FREEZE]--;
        this.propsUsedThisLevel = true;
        this.achievementManager.recordPropUsed();
        this.challengeManager.freeze(5);

        return true;
    }

    /**
     * 重置所有道具次数
     */
    public resetProps(): void {
        this.props = {
            [PropType.SHUFFLE]: 3,
            [PropType.UNDO]: 3,
            [PropType.REMOVE]: 1,
            [PropType.HINT]: 2,
            [PropType.FREEZE]: 1,
        };
    }

    /**
     * 处理挑战超时/步数耗尽
     * @param reason 超时原因
     */
    private handleChallengeExpire(reason: 'time' | 'steps'): void {
        if (this.state !== GameState.PLAYING) return;
        this.handleFailure(reason);
    }

    /**
     * 处理通关成功
     */
    private handleSuccess(): void {
        const clearTime = (Date.now() - this.levelStartTime) / 1000;
        this.challengeManager.stop();

        getDifficultyManager().addRecord({
            level: this.currentLevel,
            success: true,
            clearTime,
            usedProps: this.propsUsedThisLevel,
        });

        this.achievementManager.recordWin(clearTime, this.propsUsedThisLevel);

        const nextLevel = this.currentLevel + 1;
        this.setState(GameState.SUCCESS);

    }

    /**
     * 处理失败
     * @param reason 失败原因
     */
    private handleFailure(reason: 'slots' | 'time' | 'steps'): void {
        this.lastFailureReason = reason;
        this.challengeManager.stop();

        getDifficultyManager().addRecord({
            level: this.currentLevel,
            success: false,
            clearTime: 0,
            usedProps: this.propsUsedThisLevel,
        });

        this.achievementManager.recordFail();

        this.setState(GameState.FAILED);
    }

    /**
     * 获取失败原因描述
     * @returns 失败原因文字
     */
    public getFailureReason(): string {
        if (this.lastFailureReason === 'time') return '时间用尽！';
        if (this.lastFailureReason === 'steps') return '步数用尽！';
        return '槽位已满，游戏结束！';
    }
}
