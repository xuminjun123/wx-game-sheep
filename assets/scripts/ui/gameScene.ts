import { GameManager } from '../core/gameManager';
import { ICard, CardState, GAME_CONFIG, CardType, GameState, UI_CONFIG } from '../utils/types';

interface IButton {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    text: string;
}

export class GameScene {
    private ctx: CanvasRenderingContext2D;
    private gameManager: GameManager;
    private screenWidth: number;
    private screenHeight: number;

    // 渲染参数
    private cardWidth = GAME_CONFIG.CARD_SIZE.width;
    private cardHeight = GAME_CONFIG.CARD_SIZE.height;
    private slotY: number = 0;
    private tempY: number = 0;

    private propButtons: IButton[] = [];

    private colors: Record<number, string> = {
        [CardType.SHEEP]: '#FFB6C1',
        [CardType.GRASS]: '#90EE90',
        [CardType.WOLF]: '#A9A9A9',
        [CardType.CARROT]: '#FFA07A',
        [CardType.FLOWER]: '#FFD700',
        [CardType.TREE]: '#2E8B57',
        [CardType.CLOUD]: '#87CEEB',
        [CardType.SUN]: '#FFA500',
        [CardType.MOON]: '#F5F5DC',
        [CardType.STAR]: '#FFD700',
        [CardType.HEART]: '#FF69B4',
        [CardType.DIAMOND]: '#00CED1',
        [CardType.BELL]: '#DAA520',
        [CardType.FIRE]: '#FF4500',
        [CardType.LEAF]: '#32CD32',
        [CardType.SNOW]: '#ADD8E6',
        [CardType.COIN]: '#FFD700',
        [CardType.CROWN]: '#9370DB',
        [CardType.GIFT]: '#FF6347',
        [CardType.MUSHROOM]: '#8B4513',
    };

    private emojis: Record<number, string> = {
        [CardType.SHEEP]: '🐑',
        [CardType.GRASS]: '🌿',
        [CardType.WOLF]: '🐺',
        [CardType.CARROT]: '🥕',
        [CardType.FLOWER]: '🌸',
        [CardType.TREE]: '🌳',
        [CardType.CLOUD]: '☁️',
        [CardType.SUN]: '☀️',
        [CardType.MOON]: '🌙',
        [CardType.STAR]: '⭐',
        [CardType.HEART]: '❤️',
        [CardType.DIAMOND]: '💎',
        [CardType.BELL]: '🔔',
        [CardType.FIRE]: '🔥',
        [CardType.LEAF]: '🍂',
        [CardType.SNOW]: '❄️',
        [CardType.COIN]: '💰',
        [CardType.CROWN]: '👑',
        [CardType.GIFT]: '🎁',
        [CardType.MUSHROOM]: '🍄',
    };

    constructor(gameManager: GameManager) {
        this.ctx = canvas.getContext('2d')!;
        this.gameManager = gameManager;
        this.screenWidth = canvas.width;
        this.screenHeight = canvas.height;

        // 槽位在屏幕底部上方一点
        this.slotY = this.screenHeight - this.cardHeight - 40;

        // 暂存区在槽位上方
        this.tempY = this.slotY - this.cardHeight - 20;

        // 道具按钮在暂存区上方
        this.initPropButtons();

        this.initTouchEvents();
    }

    private initPropButtons() {
        const btnWidth = 80;
        const btnHeight = 40;
        const gap = 20;
        const totalWidth = btnWidth * 3 + gap * 2;
        const startX = (this.screenWidth - totalWidth) / 2;
        const startY = this.tempY - btnHeight - 20;

        this.propButtons = [
            { id: 'shuffle', x: startX, y: startY, width: btnWidth, height: btnHeight, text: '🔀 洗牌' },
            { id: 'undo', x: startX + btnWidth + gap, y: startY, width: btnWidth, height: btnHeight, text: '↩️ 撤回' },
            { id: 'remove', x: startX + (btnWidth + gap) * 2, y: startY, width: btnWidth, height: btnHeight, text: '⬆️ 移出' },
            { id: 'restart', x: this.screenWidth - 100, y: 40, width: 80, height: 36, text: '🔄 重开' },
        ];
    }

    private touchHandler!: (res: any) => void;

    private initTouchEvents() {
        this.touchHandler = (res: any) => {
            if (!res.touches || res.touches.length === 0) return;
            const touch = res.touches[0];
            const x = touch.clientX;
            const y = touch.clientY;

            this.handleClick(x, y);
        };
        wx.onTouchStart(this.touchHandler);
    }

    public destroy() {
        if (typeof wx !== 'undefined' && wx.offTouchStart) {
            wx.offTouchStart(this.touchHandler);
        }
    }

    private handleClick(x: number, y: number) {
        // 1. 检查道具点击
        for (const btn of this.propButtons) {
            if (x >= btn.x && x <= btn.x + btn.width &&
                y >= btn.y && y <= btn.y + btn.height) {
                if (btn.id === 'shuffle') this.gameManager.useShuffle();
                if (btn.id === 'undo') this.gameManager.useUndo();
                if (btn.id === 'remove') this.gameManager.useRemove();
                if (btn.id === 'restart') this.gameManager.startLevel(this.gameManager.getCurrentLevel());
                return;
            }
        }

        const allCards = this.gameManager.getCards();

        // 2. 检查暂存区卡牌点击
        const tempCards = allCards.filter(c => c.state === CardState.TEMP);
        for (const card of tempCards) {
            if (this.isPointInCard(x, y, card)) {
                this.gameManager.onCardClick(card.uuid);
                return;
            }
        }

        // 3. 检查地图卡牌点击 (从顶层到底层遍历)
        // 过滤出在地图上的卡牌，按层级从高到低排序
        const mapCards = allCards
            .filter(c => c.state === CardState.MAP)
            .sort((a, b) => b.layer - a.layer);

        for (const card of mapCards) {
            if (!card.isCovered && this.isPointInCard(x, y, card)) {
                this.gameManager.onCardClick(card.uuid);
                return; // 点击了一张后直接返回
            }
        }
    }

    private isPointInCard(x: number, y: number, card: ICard): boolean {
        return x >= card.x && x <= card.x + card.width &&
            y >= card.y && y <= card.y + card.height;
    }

    // 随机生成足够多的颜色以应对高等级
    private getCardColor(type: number): string {
        if (this.colors[type]) return this.colors[type];
        // 随机生成一个柔和的颜色
        const r = Math.floor(Math.random() * 127 + 128).toString(16);
        const g = Math.floor(Math.random() * 127 + 128).toString(16);
        const b = Math.floor(Math.random() * 127 + 128).toString(16);
        this.colors[type] = `#${r}${g}${b}`;
        return this.colors[type];
    }

    public render() {
        // 绘制背景渐变
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.screenHeight);
        gradient.addColorStop(0, UI_CONFIG.COLORS.BG_GRADIENT[0]);
        gradient.addColorStop(1, UI_CONFIG.COLORS.BG_GRADIENT[1]);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        const allCards = this.gameManager.getCards();

        // 1. 渲染地图上的卡牌 (按层级从低到高绘制，保证上层遮挡下层)
        const mapCards = allCards
            .filter(c => c.state === CardState.MAP)
            .sort((a, b) => a.layer - b.layer);

        mapCards.forEach(card => this.drawCard(card));

        // 2. 渲染槽位
        this.drawSlot(allCards.filter(c => c.state === CardState.SLOT));

        // 3. 渲染暂存区
        this.drawTempStorage(allCards.filter(c => c.state === CardState.TEMP));

        // 4. 渲染道具按钮
        this.drawProps();

        // 5. 渲染UI文字信息
        this.drawUI();
    }

    private drawCard(card: ICard) {
        this.ctx.save();

        const radius = UI_CONFIG.RADII.CARD;

        // 绘制卡牌阴影
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
        this.ctx.shadowBlur = 6;
        this.ctx.shadowOffsetY = 3;

        // 绘制卡牌主体（圆角）
        this.ctx.fillStyle = card.isCovered ? UI_CONFIG.COLORS.CARD_COVERED : UI_CONFIG.COLORS.CARD_WHITE;
        this.ctx.beginPath();
        this.ctx.roundRect(card.x, card.y, card.width, card.height, radius);
        this.ctx.fill();

        // 绘制边框
        this.ctx.shadowColor = 'transparent';
        this.ctx.strokeStyle = card.isCovered ? UI_CONFIG.COLORS.CARD_BORDER_COVERED : UI_CONFIG.COLORS.CARD_BORDER;
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        // 绘制内部图案区域
        const innerMargin = 6;
        this.ctx.fillStyle = card.isCovered ? '#757575' : this.getCardColor(card.type);
        this.ctx.beginPath();
        this.ctx.roundRect(
            card.x + innerMargin,
            card.y + innerMargin,
            card.width - innerMargin * 2,
            card.height - innerMargin * 2,
            radius - 2
        );
        this.ctx.fill();

        // 绘制图案文字(Emoji)
        const emoji = this.emojis[card.type] || '?';
        this.ctx.fillStyle = card.isCovered ? '#bdbdbd' : '#333333';
        this.ctx.font = '36px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(
            emoji,
            card.x + card.width / 2,
            card.y + card.height / 2 + 4
        );

        // 如果被遮挡，绘制半透明黑底
        if (card.isCovered) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            this.ctx.beginPath();
            this.ctx.roundRect(card.x, card.y, card.width, card.height, radius);
            this.ctx.fill();
        }

        this.ctx.restore();
    }

    private drawSlot(slotCards: ICard[]) {
        const slotWidth = GAME_CONFIG.MAX_SLOT_COUNT * (this.cardWidth + 2) + 10;
        const slotHeight = this.cardHeight + 10;
        const startX = (this.screenWidth - slotWidth) / 2;

        // 绘制槽位底框
        this.ctx.fillStyle = UI_CONFIG.COLORS.SLOT_BG;
        this.ctx.fillRect(startX, this.slotY - 5, slotWidth, slotHeight);

        this.ctx.strokeStyle = UI_CONFIG.COLORS.SLOT_BORDER;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(startX, this.slotY - 5, slotWidth, slotHeight);

        // 绘制槽位内的卡牌
        // 按实际排序后的索引渲染位置
        slotCards.forEach((card, index) => {
            card.x = startX + 5 + index * (this.cardWidth + 2);
            card.y = this.slotY;
            card.isCovered = false; // 槽位内的卡牌绝不被遮挡

            this.drawCard(card);
        });
    }

    private drawTempStorage(tempCards: ICard[]) {
        // 暂存区最多3个位置
        const maxTempCount = 3;
        const slotWidth = maxTempCount * (this.cardWidth + 2) + 10;
        const slotHeight = this.cardHeight + 10;
        const startX = (this.screenWidth - slotWidth) / 2;

        // 绘制暂存区底框
        this.ctx.fillStyle = UI_CONFIG.COLORS.TEMP_BG;
        this.ctx.fillRect(startX, this.tempY - 5, slotWidth, slotHeight);

        this.ctx.strokeStyle = UI_CONFIG.COLORS.TEMP_BORDER;
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(startX, this.tempY - 5, slotWidth, slotHeight);

        // 绘制暂存区内的卡牌
        tempCards.forEach((card, index) => {
            card.x = startX + 5 + index * (this.cardWidth + 2);
            card.y = this.tempY;
            card.isCovered = false;

            this.drawCard(card);
        });
    }

    private drawProps() {
        const propsCount = this.gameManager.getProps();

        this.propButtons.forEach(btn => {
            // 按钮背景
            this.ctx.fillStyle = UI_CONFIG.COLORS.BTN_PRIMARY;
            this.ctx.beginPath();
            this.ctx.roundRect(btn.x, btn.y, btn.width, btn.height, UI_CONFIG.RADII.BUTTON);
            this.ctx.fill();

            // 按钮文字
            this.ctx.fillStyle = UI_CONFIG.COLORS.BTN_TEXT;
            this.ctx.font = '14px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(btn.text, btn.x + btn.width / 2, btn.y + btn.height / 2 - 5);

            // 剩余次数
            let count = 0;
            if (btn.id === 'shuffle') count = propsCount.shuffle;
            if (btn.id === 'undo') count = propsCount.undo;
            if (btn.id === 'remove') count = propsCount.remove;

            this.ctx.font = '12px Arial';
            this.ctx.fillText(`剩余: ${count}`, btn.x + btn.width / 2, btn.y + btn.height / 2 + 10);
        });
    }

    private drawUI() {
        const allCards = this.gameManager.getCards();
        const mapCards = allCards.filter(c => c.state === CardState.MAP);
        const level = this.gameManager.getCurrentLevel();

        this.ctx.fillStyle = '#333';
        this.ctx.font = 'bold 24px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(`关卡: ${level}`, 20, 40);

        this.ctx.font = '20px Arial';
        this.ctx.fillText(`剩余卡牌: ${mapCards.length}`, 20, 80);

        // 游戏状态如果在成功/失败，居中显示大字
        const state = this.gameManager.getState();
        if (state === GameState.SUCCESS || state === GameState.FAILED) {
            this.ctx.fillStyle = state === GameState.SUCCESS ? '#4CAF50' : '#F44336';
            this.ctx.font = 'bold 48px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(
                state === GameState.SUCCESS ? '关卡通过！' : '游戏结束！',
                this.screenWidth / 2,
                this.screenHeight / 2 - 100
            );
        }
    }
}
