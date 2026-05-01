import { ICard, CardState, GAME_CONFIG } from '../utils/types';

interface UndoRecord {
    card: ICard;
    originalState: CardState;
    beforeSlots: ICard[];
    beforeTemp: ICard[];
}

export class SlotManager {
    private slots: ICard[] = [];
    private tempStorage: ICard[] = [];
    private undoStack: UndoRecord[] = [];

    public getSlots(): readonly ICard[] {
        return this.slots;
    }

    public getTempStorage(): readonly ICard[] {
        return this.tempStorage;
    }

    /**
     * 将卡牌插入槽位，触发匹配检测，并记录撤销信息
     * @param card 要插入的卡牌
     * @returns 是否触发了消除
     */
    public insertCard(card: ICard): boolean {
        const record: UndoRecord = {
            card,
            originalState: card.state,
            beforeSlots: this.slots.slice(),
            beforeTemp: this.tempStorage.slice(),
        };

        this.insertIntoSlots(card);
        this.checkAndRemoveMatches();
        this.undoStack.push(record);
        this.syncCardState();
        return true;
    }

    public isFull(): boolean {
        return this.slots.length >= GAME_CONFIG.MAX_SLOT_COUNT;
    }

    /**
     * 撤销最后一次操作，恢复槽位和暂存区快照
     * @returns 被撤回的卡牌，无可撤销则返回 null
     */
    public undo(): ICard | null {
        const record = this.undoStack.pop();
        if (!record) return null;

        this.slots = record.beforeSlots.slice();
        this.tempStorage = record.beforeTemp.slice();

        record.card.state = record.originalState;
        record.card.slotIndex = -1;

        this.syncCardState();
        return record.card;
    }

    /**
     * 将槽位末尾指定数量的卡牌移入暂存区
     * @param count 移出数量
     * @returns 被移出的卡牌数组
     */
    public removeLastToTemp(count: number = 3): ICard[] {
        const removed: ICard[] = [];

        for (let i = 0; i < count && this.slots.length > 0; i++) {
            removed.push(this.slots.pop()!);
        }

        this.tempStorage.push(...removed);
        this.syncCardState();
        return removed;
    }

    /**
     * 从暂存区恢复最后一张卡牌到槽位
     * @returns 如果触发消除返回 null，否则返回恢复的卡牌
     */
    public restoreFromTemp(): ICard | null {
        if (this.tempStorage.length === 0) return null;

        const card = this.tempStorage.pop()!;
        this.insertIntoSlots(card);
        const removed = this.checkAndRemoveMatches();
        this.syncCardState();
        return removed.length > 0 ? null : card;
    }

    /**
     * 将暂存区中的指定卡牌移入槽位
     * @param card 要移动的卡牌
     * @returns 是否触发了消除
     */
    public moveFromTempToSlot(card: ICard): boolean {
        const index = this.tempStorage.findIndex(c => c.uuid === card.uuid);
        if (index === -1) return false;

        const record: UndoRecord = {
            card,
            originalState: card.state,
            beforeSlots: this.slots.slice(),
            beforeTemp: this.tempStorage.slice(),
        };

        this.tempStorage.splice(index, 1);
        this.insertIntoSlots(card);
        this.checkAndRemoveMatches();
        this.undoStack.push(record);
        this.syncCardState();
        return true;
    }

    public shuffle(): void {
        for (let i = this.slots.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.slots[i], this.slots[j]] = [this.slots[j], this.slots[i]];
        }
        this.syncCardState();
    }

    public reset(): void {
        this.slots = [];
        this.tempStorage = [];
        this.undoStack = [];
    }

    private insertIntoSlots(card: ICard): void {
        card.isCovered = false;
        const sameTypeIndex = this.slots.findIndex(s => s.type === card.type);
        if (sameTypeIndex !== -1) {
            this.slots.splice(sameTypeIndex + 1, 0, card);
        } else {
            this.slots.push(card);
        }
    }

    /**
     * 检测槽位中连续 3 张同类型卡牌并移除
     * @returns 被移除的卡牌数组（仅用于 restoreFromTemp 判断）
     */
    private checkAndRemoveMatches(): ICard[] {
        if (this.slots.length < GAME_CONFIG.MATCH_COUNT) {
            return [];
        }

        for (let i = 0; i <= this.slots.length - GAME_CONFIG.MATCH_COUNT; i++) {
            const type = this.slots[i].type;
            let count = 1;

            for (let j = i + 1; j < this.slots.length; j++) {
                if (this.slots[j].type === type) {
                    count++;
                } else {
                    break;
                }
            }

            if (count >= GAME_CONFIG.MATCH_COUNT) {
                const removedCards = this.slots.splice(i, GAME_CONFIG.MATCH_COUNT);
                removedCards.forEach(c => {
                    c.state = CardState.REMOVED;
                    c.slotIndex = -1;
                });
                return removedCards;
            }
        }

        return [];
    }

    private syncCardState(): void {
        this.slots.forEach((card, index) => {
            card.state = CardState.SLOT;
            card.slotIndex = index;
        });

        this.tempStorage.forEach(card => {
            card.state = CardState.TEMP;
            card.slotIndex = -1;
        });
    }
}
