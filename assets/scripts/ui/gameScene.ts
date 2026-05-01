import { GameManager } from '../core/gameManager';
import { ICard, CardState, GAME_CONFIG, CardType, GameState, UI_CONFIG, ChallengeMode, AchievementType } from '../utils/types';
import { WechatUtils } from '../utils/helpers';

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
    private safeArea: { top: number; bottom: number; left: number; right: number; width: number; height: number };

    // 渲染参数
    private cardWidth = GAME_CONFIG.CARD_SIZE.width;
    private cardHeight = GAME_CONFIG.CARD_SIZE.height;
    private slotY: number = 0;
    private tempY: number = 0;
    private topUIOffset: number = 20; // 顶部 UI 基础偏移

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

    constructor(gameManager: GameManager, canvas: WxCanvas) {
        this.ctx = canvas.getContext('2d')!;
        this.gameManager = gameManager;

        const sysInfo = WechatUtils.getSystemInfo();
        this.screenWidth = sysInfo.screenWidth;
        this.screenHeight = sysInfo.screenHeight;
        this.safeArea = sysInfo.safeArea;

        // 顶部 UI 偏移：根据安全区域顶部调整，至少保留 20 像素
        this.topUIOffset = Math.max(20, this.safeArea.top);

        // 槽位在安全区域底部上方 40 像素，避免被底部 Home 条遮挡
        this.slotY = this.safeArea.bottom - this.cardHeight - 20;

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
            { id: 'restart', x: this.screenWidth - 100, y: this.topUIOffset + 20, width: 80, height: 36, text: '🔄 重开' },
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
        this.drawBackground();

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

    private drawBackground() {
        const bgColors = this.gameManager.getTheme().bgColors;
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.screenHeight);
        gradient.addColorStop(0, bgColors[0]);
        gradient.addColorStop(1, bgColors[1]);
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        // 绘制一些背景装饰（如微弱的圆圈）
        this.ctx.save();
        this.ctx.globalAlpha = 0.05;
        this.ctx.fillStyle = '#FFFFFF';

        // 固定位置的装饰圆圈
        const decos = [
            { x: 50, y: 100, r: 80 },
            { x: this.screenWidth - 80, y: 200, r: 120 },
            { x: 100, y: this.screenHeight - 150, r: 100 },
            { x: this.screenWidth - 100, y: this.screenHeight - 300, r: 60 },
            { x: this.screenWidth / 2, y: this.screenHeight / 2, r: 200 },
        ];

        decos.forEach(d => {
            this.ctx.beginPath();
            this.ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
            this.ctx.fill();
        });

        // 绘制一些网格点
        this.ctx.globalAlpha = 0.1;
        const spacing = 40;
        for (let ix = 0; ix < this.screenWidth; ix += spacing) {
            for (let iy = 0; iy < this.screenHeight; iy += spacing) {
                this.ctx.beginPath();
                this.ctx.arc(ix, iy, 1, 0, Math.PI * 2);
                this.ctx.fill();
            }
        }

        this.ctx.restore();
    }

    private drawCard(card: ICard) {
        this.drawCardAt(card, card.x, card.y, card.isCovered);
    }

    private drawCardAt(card: ICard, x: number, y: number, isCovered: boolean) {
        this.ctx.save();

        const radius = UI_CONFIG.RADII.CARD;
        const w = card.width;
        const h = card.height;
        const thickness = 4; // 3D 厚度

        // 1. 绘制卡牌侧边（厚度感）
        this.ctx.fillStyle = isCovered ? '#616161' : '#E0E0E0';
        this.ctx.beginPath();
        this.ctx.roundRect(x, y + thickness, w, h, [radius]);
        this.ctx.fill();

        // 2. 绘制卡牌主体投影
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        this.ctx.shadowBlur = 8;
        this.ctx.shadowOffsetY = 4;

        // 3. 绘制卡牌正面
        const cardBg = isCovered ? UI_CONFIG.COLORS.CARD_COVERED : UI_CONFIG.COLORS.CARD_WHITE;
        const gradient = this.ctx.createLinearGradient(x, y, x, y + h);
        if (isCovered) {
            gradient.addColorStop(0, '#9e9e9e');
            gradient.addColorStop(1, '#757575');
        } else {
            gradient.addColorStop(0, '#ffffff');
            gradient.addColorStop(1, '#f5f5f5');
        }

        this.ctx.fillStyle = gradient;
        this.ctx.beginPath();
        this.ctx.roundRect(x, y, w, h, [radius]);
        this.ctx.fill();

        // 重置投影
        this.ctx.shadowColor = 'transparent';

        // 4. 绘制边框
        this.ctx.strokeStyle = isCovered ? UI_CONFIG.COLORS.CARD_BORDER_COVERED : UI_CONFIG.COLORS.CARD_BORDER;
        this.ctx.lineWidth = 1.5;
        this.ctx.stroke();

        // 5. 绘制内部装饰区域
        const innerMargin = 8;
        const innerRadius = Math.max(0, radius - 2);
        const innerColor = isCovered ? '#757575' : this.getCardColor(card.type);

        // 内部区域渐变
        const innerGradient = this.ctx.createLinearGradient(x + innerMargin, y + innerMargin, x + innerMargin, y + h - innerMargin);
        innerGradient.addColorStop(0, innerColor);
        innerGradient.addColorStop(1, this.adjustColor(innerColor, -20)); // 稍深一点

        this.ctx.fillStyle = innerGradient;
        this.ctx.beginPath();
        this.ctx.roundRect(
            x + innerMargin,
            y + innerMargin,
            w - innerMargin * 2,
            h - innerMargin * 2,
            [innerRadius]
        );
        this.ctx.fill();

        // 6. 绘制图标 (Emoji)
        const emoji = this.emojis[card.type] || '?';
        this.ctx.fillStyle = isCovered ? 'rgba(0,0,0,0.3)' : '#333333';
        this.ctx.font = 'bold 36px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';

        // 给 Emoji 增加一点光影感
        if (!isCovered) {
            this.ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
            this.ctx.shadowBlur = 2;
        }
        this.ctx.fillText(emoji, x + w / 2, y + h / 2 + 2);
        this.ctx.restore();

        // 7. 遮挡阴影
        if (isCovered) {
            this.ctx.save();
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
            this.ctx.beginPath();
            this.ctx.roundRect(x, y, w, h, [radius]);
            this.ctx.fill();
            this.ctx.restore();
        }

        // 8. 高亮效果（提示）
        if (card.highlighted) {
            const blink = Math.floor(Date.now() / 400) % 2 === 0;
            if (blink) {
                this.ctx.save();
                this.ctx.strokeStyle = '#FFD700';
                this.ctx.lineWidth = 4;
                this.ctx.shadowColor = '#FFD700';
                this.ctx.shadowBlur = 10;
                this.ctx.beginPath();
                this.ctx.roundRect(x - 2, y - 2, w + 4, h + 4, [radius + 2]);
                this.ctx.stroke();
                this.ctx.restore();
            }
        }
    }

    /** 辅助函数：调整颜色亮度 */
    private adjustColor(hex: string, amount: number): string {
        let usePound = false;
        if (hex[0] === "#") {
            hex = hex.slice(1);
            usePound = true;
        }
        const num = parseInt(hex, 16);
        let r = (num >> 16) + amount;
        if (r > 255) r = 255; else if (r < 0) r = 0;
        let b = ((num >> 8) & 0x00FF) + amount;
        if (b > 255) b = 255; else if (b < 0) b = 0;
        let g = (num & 0x0000FF) + amount;
        if (g > 255) g = 255; else if (g < 0) g = 0;
        return (usePound ? "#" : "") + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
    }

    private drawSlot(slotCards: ICard[]) {
        const slotWidth = GAME_CONFIG.MAX_SLOT_COUNT * (this.cardWidth + 2) + 20;
        const slotHeight = this.cardHeight + 20;
        const startX = (this.screenWidth - slotWidth) / 2;
        const radius = UI_CONFIG.RADII.CONTAINER;

        this.ctx.save();

        // 1. 绘制容器外发光
        this.ctx.shadowColor = 'rgba(255, 255, 255, 0.2)';
        this.ctx.shadowBlur = 10;

        // 2. 绘制容器主体 (Glassmorphism)
        this.ctx.fillStyle = UI_CONFIG.COLORS.SLOT_BG;
        this.ctx.beginPath();
        this.ctx.roundRect(startX, this.slotY - 10, slotWidth, slotHeight, [radius]);
        this.ctx.fill();

        // 3. 绘制容器边框
        this.ctx.shadowColor = 'transparent';
        this.ctx.strokeStyle = UI_CONFIG.COLORS.SLOT_BORDER;
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        // 4. 绘制内部阴影效果 (模拟凹陷)
        this.ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
        this.ctx.lineWidth = 1;
        this.ctx.beginPath();
        this.ctx.roundRect(startX + 2, this.slotY - 8, slotWidth - 4, slotHeight - 4, [radius - 2]);
        this.ctx.stroke();

        this.ctx.restore();

        slotCards.forEach((card, index) => {
            const drawX = startX + 10 + index * (this.cardWidth + 2);
            this.drawCardAt(card, drawX, this.slotY, false);
        });
    }

    private drawTempStorage(tempCards: ICard[]) {
        // 暂存区最多3个位置
        const maxTempCount = 3;
        const slotWidth = maxTempCount * (this.cardWidth + 2) + 20;
        const slotHeight = this.cardHeight + 20;
        const startX = (this.screenWidth - slotWidth) / 2;
        const radius = UI_CONFIG.RADII.CONTAINER;

        this.ctx.save();

        // 1. 绘制容器主体
        this.ctx.fillStyle = UI_CONFIG.COLORS.TEMP_BG;
        this.ctx.beginPath();
        this.ctx.roundRect(startX, this.tempY - 10, slotWidth, slotHeight, [radius]);
        this.ctx.fill();

        // 2. 绘制容器边框
        this.ctx.strokeStyle = UI_CONFIG.COLORS.TEMP_BORDER;
        this.ctx.lineWidth = 2;
        this.ctx.stroke();

        this.ctx.restore();

        tempCards.forEach((card, index) => {
            const drawX = startX + 10 + index * (this.cardWidth + 2);
            this.drawCardAt(card, drawX, this.tempY, false);
        });
    }

    private drawProps() {
        const propsCount = this.gameManager.getProps();

        this.propButtons.forEach(btn => {
            this.ctx.save();

            // 1. 按钮投影
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
            this.ctx.shadowBlur = 6;
            this.ctx.shadowOffsetY = 3;

            // 2. 按钮渐变背景
            const gradient = this.ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.height);
            if (btn.id === 'restart') {
                gradient.addColorStop(0, '#FF7043');
                gradient.addColorStop(1, '#F4511E');
            } else {
                gradient.addColorStop(0, '#66BB6A');
                gradient.addColorStop(1, '#43A047');
            }

            this.ctx.fillStyle = gradient;
            this.ctx.beginPath();
            this.ctx.roundRect(btn.x, btn.y, btn.width, btn.height, [UI_CONFIG.RADII.BUTTON]);
            this.ctx.fill();

            // 3. 按钮边框 (高光)
            this.ctx.shadowColor = 'transparent';
            this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
            this.ctx.lineWidth = 1.5;
            this.ctx.stroke();

            // 4. 按钮文字
            this.ctx.fillStyle = UI_CONFIG.COLORS.BTN_TEXT;
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';

            if (btn.id === 'restart') {
                this.ctx.font = 'bold 14px Arial';
                this.ctx.fillText(btn.text, btn.x + btn.width / 2, btn.y + btn.height / 2);
            } else {
                this.ctx.font = 'bold 15px Arial';
                this.ctx.fillText(btn.text, btn.x + btn.width / 2, btn.y + btn.height / 2 - 7);

                let count = 0;
                if (btn.id === 'shuffle') count = propsCount.shuffle;
                if (btn.id === 'undo') count = propsCount.undo;
                if (btn.id === 'remove') count = propsCount.remove;
                if (btn.id === 'hint') count = propsCount.hint;
                if (btn.id === 'freeze') count = propsCount.freeze;

                this.ctx.font = '11px Arial';
                this.ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
                this.ctx.fillText(`剩余: ${count}`, btn.x + btn.width / 2, btn.y + btn.height / 2 + 10);
            }

            this.ctx.restore();
        });
    }

    private drawUI() {
        const allCards = this.gameManager.getCards();
        const mapCards = allCards.filter(c => c.state === CardState.MAP);
        const level = this.gameManager.getCurrentLevel();
        const theme = this.gameManager.getTheme();

        this.ctx.save();
        const isDark = this.isDarkBg(theme.bgColors);
        const textColor = isDark ? '#FFFFFF' : '#333333';

        // 1. 关卡名称和编号
        this.ctx.fillStyle = textColor;
        this.ctx.shadowColor = isDark ? 'rgba(0,0,0,0.5)' : 'rgba(255,255,255,0.5)';
        this.ctx.shadowBlur = 4;

        this.ctx.font = 'bold 18px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(theme.name, 25, this.topUIOffset);

        this.ctx.font = 'bold 32px Arial';
        this.ctx.fillText(`LEVEL ${level}`, 25, this.topUIOffset + 25);

        // 2. 剩余卡牌数 (增加一个小图标感)
        this.ctx.font = '16px Arial';
        this.ctx.fillStyle = isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.6)';
        this.ctx.fillText(`🎴 剩余卡牌: ${mapCards.length}`, 25, this.topUIOffset + 65);

        // 3. 挑战状态
        const challengeState = this.gameManager.getChallengeState();
        if (challengeState.mode !== ChallengeMode.NONE) {
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'top';

            // 绘制一个半透明的背景框给倒计时
            const timerWidth = 140;
            const timerHeight = 36;
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            this.ctx.beginPath();
            this.ctx.roundRect((this.screenWidth - timerWidth) / 2, this.topUIOffset - 5, timerWidth, timerHeight, [18]);
            this.ctx.fill();

            if (challengeState.mode === ChallengeMode.TIMED) {
                if (challengeState.isFrozen && challengeState.freezeEndAt > Date.now()) {
                    const sec = Math.max(0, Math.ceil((challengeState.freezeEndAt - Date.now()) / 1000));
                    this.ctx.fillStyle = '#4FC3F7';
                    this.ctx.font = 'bold 18px Arial';
                    this.ctx.fillText(`❄️ 冻结 ${sec}s`, this.screenWidth / 2, this.topUIOffset + 3);
                } else {
                    const isLowTime = challengeState.timeRemaining <= 10;
                    this.ctx.fillStyle = isLowTime ? '#FF5252' : '#FFFFFF';
                    this.ctx.font = 'bold 20px Arial';
                    this.ctx.fillText(`⏱ ${challengeState.timeRemaining}s`, this.screenWidth / 2, this.topUIOffset + 1);
                }
            } else if (challengeState.mode === ChallengeMode.STEPPED) {
                this.ctx.fillStyle = '#FFB74D';
                this.ctx.font = 'bold 18px Arial';
                this.ctx.fillText(`👣 步数: ${challengeState.stepsRemaining}`, this.screenWidth / 2, this.topUIOffset + 3);
            }
        }

        // 4. 游戏结束状态
        const state = this.gameManager.getState();
        if (state === GameState.SUCCESS || state === GameState.FAILED) {
            // 绘制全屏半透明遮罩
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            this.ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

            this.ctx.shadowColor = 'rgba(0,0,0,0.5)';
            this.ctx.shadowBlur = 15;
            this.ctx.fillStyle = state === GameState.SUCCESS ? '#81C784' : '#E57373';
            this.ctx.font = 'bold 54px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';

            const text = state === GameState.SUCCESS ? 'MISSION CLEAR' : 'GAME OVER';
            this.ctx.fillText(text, this.screenWidth / 2, this.screenHeight / 2 - 100);

            this.ctx.font = '24px Arial';
            this.ctx.fillStyle = '#FFFFFF';
            this.ctx.fillText('点击上方重开按钮再次挑战', this.screenWidth / 2, this.screenHeight / 2 - 30);
        }

        this.ctx.restore();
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
            const barY = this.topUIOffset + 85 + index * 44;
            const barWidth = this.screenWidth - 40;
            const barX = 20;

            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
            this.ctx.beginPath();
            this.ctx.roundRect(barX, barY, barWidth, 38, [8]);
            this.ctx.fill();

            this.ctx.fillStyle = '#FFD700';
            this.ctx.font = 'bold 16px Arial';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'middle';
            this.ctx.fillText(`🏆 成就解锁: ${n.name}！`, this.screenWidth / 2, barY + 19);
        });
    }
}
