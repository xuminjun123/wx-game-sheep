import { ICard, GameState, CardState, PropType } from '../utils/types';
import { updateCoverStatus, getClickableCards } from './cardCoverChecker';
import { SlotManager } from './slotManager';
import { generateLevel, getLevelConfig, shuffleUncovedCards } from './levelGenerator';
import { WechatUtils } from '../utils/helpers';

/**
 * 游戏管理器 - 统一管理游戏状态、卡牌数据、道具使用
 * 作为核心业务层，不依赖任何渲染引擎 API
 */
export class GameManager {
    /** 当前游戏状态 */
    private state: GameState = GameState.INIT;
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
    };
    /** 场上剩余可操作卡牌计数（MAP + TEMP 状态） */
    private activeCount: number = 0;
    /** 状态变更回调 */
    private onStateChange?: (state: GameState) => void;
    /** 卡牌数据变更回调 */
    private onCardsChange?: (cards: ICard[]) => void;
    /** 槽位数据变更回调 */
    private onSlotsChange?: (slots: readonly ICard[]) => void;

    constructor() {
        this.slotManager = new SlotManager();
    }

    /**
     * 注册回调函数
     * @param callbacks 回调对象
     */
    public registerCallbacks(callbacks: {
        onStateChange?: (state: GameState) => void;
        onCardsChange?: (cards: ICard[]) => void;
        onSlotsChange?: (slots: readonly ICard[]) => void;
    }): void {
        this.onStateChange = callbacks.onStateChange;
        this.onCardsChange = callbacks.onCardsChange;
        this.onSlotsChange = callbacks.onSlotsChange;
    }

    /**
     * 设置游戏状态并触发回调
     * @param newState 新状态
     */
    private setState(newState: GameState): void {
        this.state = newState;
        this.onStateChange?.(this.state);

        // 状态变更时的反馈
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
     * 初始化并开始指定关卡
     * @param level 关卡编号，默认为 1
     */
    public startLevel(level: number = 1): void {
        this.currentLevel = level;
        this.slotManager.reset();
        this.resetProps();
        this.cards = [];

        const config = getLevelConfig(this.currentLevel);
        this.cards = generateLevel(config);
        this.activeCount = this.cards.length;
        updateCoverStatus(this.cards);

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

        if (card.state === CardState.MAP) {
            WechatUtils.vibrate('light');
            this.slotManager.insertCard(card);
        } else {
            WechatUtils.vibrate('light');
            this.slotManager.moveFromTempToSlot(card);
        }

        this.activeCount--;
        updateCoverStatus(this.cards);

        this.onCardsChange?.(this.cards);
        this.onSlotsChange?.(this.slotManager.getSlots());

        if (this.activeCount === 0 && this.slotManager.getSlots().length === 0) {
            this.setState(GameState.SUCCESS);
            return true;
        }

        if (this.slotManager.isFull()) {
            this.setState(GameState.FAILED);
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
        this.slotManager.removeLastToTemp(3);
        updateCoverStatus(this.cards);

        this.onCardsChange?.(this.cards);
        this.onSlotsChange?.(this.slotManager.getSlots());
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
        };
    }
}
