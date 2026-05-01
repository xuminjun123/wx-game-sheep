import { GameManager } from '../core/gameManager';
import { ICard, CardState, GAME_CONFIG, CardType, GameState, UI_CONFIG, ChallengeMode, AchievementType } from '../utils/types';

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
    private lastClickTime = 0;
    private readonly CLICK_COOLDOWN = 150;
    private achievementNotifications: Array<{ type: AchievementType; name: string; startTime: number }> = [];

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
        const gap = 15;
        const row1TotalWidth = btnWidth * 3 + gap * 2;
        const row1StartX = (this.screenWidth - row1TotalWidth) / 2;
        const row1Y = this.tempY - btnHeight * 2 - 30;

        const row2TotalWidth = btnWidth * 2 + gap;
        const row2StartX = (this.screenWidth - row2TotalWidth) / 2;
        const row2Y = row1Y + btnHeight + 10;

        this.propButtons = [
            { id: 'shuffle', x: row1StartX, y: row1Y, width: btnWidth, height: btnHeight, text: '🔀 洗牌' },
            { id: 'undo', x: row1StartX + btnWidth + gap, y: row1Y, width: btnWidth, height: btnHeight, text: '↩️ 撤回' },
            { id: 'remove', x: row1StartX + (btnWidth + gap) * 2, y: row1Y, width: btnWidth, height: btnHeight, text: '⬆️ 移出' },
            { id: 'hint', x: row2StartX, y: row2Y, width: btnWidth, height: btnHeight, text: '💡 提示' },
            { id: 'freeze', x: row2StartX + btnWidth + gap, y: row2Y, width: btnWidth, height: btnHeight, text: '❄️ 冻结' },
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
        const now = Date.now();
        if (now - this.lastClickTime < this.CLICK_COOLDOWN) return;
        this.lastClickTime = now;

        // 1. 检查道具点击
        for (const btn of this.propButtons) {
            if (x >= btn.x && x <= btn.x + btn.width &&
                y >= btn.y && y <= btn.y + btn.height) {
                if (btn.id === 'shuffle') this.gameManager.useShuffle();
                if (btn.id === 'undo') this.gameManager.useUndo();
                if (btn.id === 'remove') this.gameManager.useRemove();
                if (btn.id === 'hint') this.gameManager.useHint();
                if (btn.id === 'freeze') this.gameManager.useFreeze();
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

    /** 获取卡牌颜色，优先使用主题 cardColorMap */
    private getCardColor(type: number): string {
        const themeColor = this.gameManager.getTheme().cardColorMap[type];
        if (themeColor) return themeColor;
        if (this.colors[type]) return this.colors[type];
        const r = Math.floor(Math.random() * 127 + 128).toString(16);
        const g = Math.floor(Math.random() * 127 + 128).toString(16);
        const b = Math.floor(Math.random() * 127 + 128).toString(16);
        this.colors[type] = `#${r}${g}${b}`;
        return this.colors[type];
    }

    public render() {
        // 绘制背景渐变
        const bgColors = this.gameManager.getTheme().bgColors;
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.screenHeight);
        gradient.addColorStop(0, bgColors[0]);
        gradient.addColorStop(1, bgColors[1]);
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

        // 6. 渲染成就通知条
        this.drawAchievementNotifications();
    }

    private drawCard(card: ICard) {
        this.drawCardAt(card, card.x, card.y, card.isCovered);
    }

    private drawCardAt(card: ICard, x: number, y: number, isCovered: boolean) {
        this.ctx.save();

        const radius = UI_CONFIG.RADII.CARD;
        const w = card.width;
        const h = card.height;

        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
        this.ctx.shadowBlur = 6;
        this.ctx.shadowOffsetY = 3;

        this.ctx.fillStyle = isCovered ? UI_CONFIG.COLORS.CARD_COVERED : UI_CONFIG.COLORS.CARD_WHITE;
        this.ctx.beginPath();
        this.ctx.roundRect(x, y, w, h, radius);
        this.ctx.fill();

        this.ctx.shadowColor = 'transparent';
        this.ctx.strokeStyle = isCovered ? UI_CONFIG.COLORS.CARD_BORDER_COVERED : UI_CONFIG.COLORS.CARD_BORDER;
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        const innerMargin = 6;
        this.ctx.fillStyle = isCovered ? '#757575' : this.getCardColor(card.type);
        this.ctx.beginPath();
        this.ctx.roundRect(
            x + innerMargin,
            y + innerMargin,
            w - innerMargin * 2,
            h - innerMargin * 2,
            radius - 2
        );
        this.ctx.fill();

        const emoji = this.emojis[card.type] || '?';
        this.ctx.fillStyle = isCovered ? '#bdbdbd' : '#333333';
        this.ctx.font = '36px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(emoji, x + w / 2, y + h / 2 + 4);

        if (isCovered) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            this.ctx.beginPath();
            this.ctx.roundRect(x, y, w, h, radius);
            this.ctx.fill();
        }

        if (card.highlighted) {
            const blink = Math.floor(Date.now() / 500) % 2 === 0;
            if (blink) {
                this.ctx.strokeStyle = '#FFD700';
                this.ctx.lineWidth = 3;
                this.ctx.beginPath();
                this.ctx.roundRect(x, y, w, h, radius);
                this.ctx.stroke();
            }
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

        slotCards.forEach((card, index) => {
            const drawX = startX + 5 + index * (this.cardWidth + 2);
            this.drawCardAt(card, drawX, this.slotY, false);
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

        tempCards.forEach((card, index) => {
            const drawX = startX + 5 + index * (this.cardWidth + 2);
            this.drawCardAt(card, drawX, this.tempY, false);
        });
    }

    private drawProps() {
        const propsCount = this.gameManager.getProps();

        this.propButtons.forEach(btn => {
            this.ctx.fillStyle = UI_CONFIG.COLORS.BTN_PRIMARY;
            this.ctx.beginPath();
            this.ctx.roundRect(btn.x, btn.y, btn.width, btn.height, UI_CONFIG.RADII.BUTTON);
            this.ctx.fill();

            if (btn.id === 'restart') {
                this.ctx.fillStyle = UI_CONFIG.COLORS.BTN_TEXT;
                this.ctx.font = '14px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.textBaseline = 'middle';
                this.ctx.fillText(btn.text, btn.x + btn.width / 2, btn.y + btn.height / 2);
                return;
            }

            this.ctx.fillStyle = UI_CONFIG.COLORS.BTN_TEXT;
            this.ctx.font = '14px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(btn.text, btn.x + btn.width / 2, btn.y + btn.height / 2 - 5);

            let count = 0;
            if (btn.id === 'shuffle') count = propsCount.shuffle;
            if (btn.id === 'undo') count = propsCount.undo;
            if (btn.id === 'remove') count = propsCount.remove;
            if (btn.id === 'hint') count = propsCount.hint;
            if (btn.id === 'freeze') count = propsCount.freeze;

            this.ctx.font = '12px Arial';
            this.ctx.fillText(`剩余: ${count}`, btn.x + btn.width / 2, btn.y + btn.height / 2 + 10);
        });
    }

    private drawUI() {
        const allCards = this.gameManager.getCards();
        const mapCards = allCards.filter(c => c.state === CardState.MAP);
        const level = this.gameManager.getCurrentLevel();
        const theme = this.gameManager.getTheme();

        const isDark = this.isDarkBg(theme.bgColors);
        this.ctx.fillStyle = isDark ? '#FFFFFF' : '#333333';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(theme.name, 20, 15);

        this.ctx.font = 'bold 24px Arial';
        this.ctx.fillText(`关卡: ${level}`, 20, 40);

        this.ctx.font = '20px Arial';
        this.ctx.fillText(`剩余卡牌: ${mapCards.length}`, 20, 75);

        const challengeState = this.gameManager.getChallengeState();
        if (challengeState.mode === ChallengeMode.TIMED) {
            if (challengeState.isFrozen && challengeState.freezeEndAt > Date.now()) {
                const sec = Math.max(0, Math.ceil((challengeState.freezeEndAt - Date.now()) / 1000));
                this.ctx.fillStyle = '#2196F3';
                this.ctx.font = 'bold 20px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(`❄️ 冻结中 ${sec}s`, this.screenWidth / 2, 20);
            } else {
                this.ctx.fillStyle = '#F44336';
                this.ctx.font = 'bold 20px Arial';
                this.ctx.textAlign = 'center';
                this.ctx.fillText(`⏱ 剩余: ${challengeState.timeRemaining}s`, this.screenWidth / 2, 20);
            }
        } else if (challengeState.mode === ChallengeMode.STEPPED) {
            this.ctx.fillStyle = '#FF9800';
            this.ctx.font = 'bold 20px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.fillText(`👣 剩余步数: ${challengeState.stepsRemaining}`, this.screenWidth / 2, 20);
        }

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

    /** 判断背景色是否为深色，用于决定文字颜色 */
    private isDarkBg(bgColors: [string, string]): boolean {
        const hex = bgColors[0].replace('#', '');
        const r = parseInt(hex.substring(0, 2), 16);
        const g = parseInt(hex.substring(2, 4), 16);
        const b = parseInt(hex.substring(4, 6), 16);
        return (r * 0.299 + g * 0.587 + b * 0.114) < 128;
    }

    /** 显示成就解锁通知 */
    public showAchievementNotification(type: AchievementType): void {
        const nameMap: Record<string, string> = {
            [AchievementType.FIRST_CLEAR]: '首次通关',
            [AchievementType.TRIPLE_MATCH_10]: '累计三消10次',
            [AchievementType.WIN_STREAK_3]: '连续通关3关',
            [AchievementType.SPEED_CLEAR]: '60秒速通',
            [AchievementType.NO_PROP_CLEAR]: '无道具通关',
        };
        this.achievementNotifications.push({
            type,
            name: nameMap[type] || '未知成就',
            startTime: Date.now(),
        });
    }

    private drawAchievementNotifications(): void {
        const now = Date.now();
        this.achievementNotifications = this.achievementNotifications.filter(n => now - n.startTime < 2000);

        this.achievementNotifications.forEach((n, index) => {
            const barY = 105 + index * 44;
            const barWidth = this.screenWidth - 40;
            const barX = 20;

            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            this.ctx.beginPath();
            this.ctx.roundRect(barX, barY, barWidth, 38, 8);
            this.ctx.fill();

            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`🏆 成就解锁: ${n.name}！`, this.screenWidth / 2, barY + 19);
        });
    }
}
