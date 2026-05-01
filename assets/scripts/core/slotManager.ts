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

    public insertCard(card: ICard): boolean {
        const record: UndoRecord = {
            card: card,
            originalState: card.state,
            beforeSlots: [...this.slots],
            beforeTemp: [...this.tempStorage],
        };

        this.insertIntoSlots(card);
        const matched = this.checkAndRemoveMatches();
        this.undoStack.push(record);
        this.syncCardState();
        return matched;
    }

    public isFull(): boolean {
        return this.slots.length >= GAME_CONFIG.MAX_SLOT_COUNT;
    }

    public undo(): ICard | null {
        const record = this.undoStack.pop();
        if (!record) return null;

        this.slots = [...record.beforeSlots];
        this.tempStorage = [...record.beforeTemp];
        
        record.card.state = record.originalState;
        record.card.slotIndex = -1;
        
        this.syncCardState();
        return record.card;
    }

    public removeLastToTemp(count: number = 3): ICard[] {
        const removed: ICard[] = [];

        for (let i = 0; i < count && this.slots.length > 0; i++) {
            removed.push(this.slots.pop()!);
        }

        this.tempStorage.push(...removed);
        this.syncCardState();
        return removed;
    }

    public restoreFromTemp(): ICard | null {
        if (this.tempStorage.length === 0) return null;

        const card = this.tempStorage.pop()!;
        this.insertIntoSlots(card);
        const matched = this.checkAndRemoveMatches();
        this.syncCardState();
        return matched ? null : card;
    }

    public moveFromTempToSlot(card: ICard): boolean {
        const index = this.tempStorage.findIndex(c => c.uuid === card.uuid);
        if (index === -1) return false;
        
        const record: UndoRecord = {
            card: card,
            originalState: card.state,
            beforeSlots: [...this.slots],
            beforeTemp: [...this.tempStorage],
        };

        this.tempStorage.splice(index, 1);
        this.insertIntoSlots(card);
        const matched = this.checkAndRemoveMatches();
        this.undoStack.push(record);
        this.syncCardState();
        return matched;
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

    private findCard(cardId: string): ICard | undefined {
        return this.slots.find(c => c.uuid === cardId)
            ?? this.tempStorage.find(c => c.uuid === cardId);
    }

    private checkAndRemoveMatches(): boolean {
        if (this.slots.length < GAME_CONFIG.MATCH_COUNT) {
            return false;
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
                return true;
            }
        }

        return false;
    }

    private syncCardState(restoreMapCardId?: string): void {
        this.slots.forEach((card, index) => {
            card.state = CardState.SLOT;
            card.slotIndex = index;
        });

        this.tempStorage.forEach(card => {
            card.state = CardState.TEMP;
            card.slotIndex = -1;
        });

        if (restoreMapCardId) {
            const card = this.findCard(restoreMapCardId);
            if (card) {
                card.state = CardState.MAP;
                card.slotIndex = -1;
            }
        }
    }
}
