import { GameManager } from '../core/gameManager';
import { ICard, CardState, GAME_CONFIG, CardType } from '../utils/types';

export class GameScene {
    private ctx: CanvasRenderingContext2D;
    private gameManager: GameManager;
    private screenWidth: number;
    private screenHeight: number;
    
    // 渲染参数
    private cardWidth = GAME_CONFIG.CARD_SIZE.width;
    private cardHeight = GAME_CONFIG.CARD_SIZE.height;
    private slotY: number = 0;
    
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

    constructor(gameManager: GameManager) {
        this.ctx = canvas.getContext('2d')!;
        this.gameManager = gameManager;
        this.screenWidth = canvas.width;
        this.screenHeight = canvas.height;
        
        // 槽位在屏幕底部上方一点
        this.slotY = this.screenHeight - this.cardHeight - 40;

        this.initTouchEvents();
    }

    private initTouchEvents() {
        wx.onTouchStart((res: any) => {
            if (!res.touches || res.touches.length === 0) return;
            const touch = res.touches[0];
            const x = touch.clientX;
            const y = touch.clientY;

            this.handleClick(x, y);
        });
    }

    private handleClick(x: number, y: number) {
        // 1. 检查道具点击 (这里先省略具体按钮判断，只写基本逻辑，可以后续加上按钮区域判断)
        // 2. 检查卡牌点击 (从顶层到底层遍历)
        const allCards = this.gameManager.getCards();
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
        // 清屏
        this.ctx.fillStyle = '#f0f0f0';
        this.ctx.fillRect(0, 0, this.screenWidth, this.screenHeight);

        const allCards = this.gameManager.getCards();
        
        // 1. 渲染地图上的卡牌 (按层级从低到高绘制，保证上层遮挡下层)
        const mapCards = allCards
            .filter(c => c.state === CardState.MAP)
            .sort((a, b) => a.layer - b.layer);
            
        mapCards.forEach(card => this.drawCard(card));

        // 2. 渲染槽位
        this.drawSlot(allCards.filter(c => c.state === CardState.SLOT));
        
        // 3. 渲染UI文字信息
        this.drawUI();
    }

    private drawCard(card: ICard) {
        this.ctx.save();
        
        // 绘制卡牌底色
        this.ctx.fillStyle = card.isCovered ? '#888888' : '#ffffff';
        // 添加阴影效果
        this.ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
        this.ctx.shadowBlur = 4;
        this.ctx.shadowOffsetY = 2;
        
        this.ctx.fillRect(card.x, card.y, card.width, card.height);
        
        // 绘制边框
        this.ctx.strokeStyle = '#cccccc';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(card.x, card.y, card.width, card.height);
        
        // 清除阴影，绘制内部图案
        this.ctx.shadowColor = 'transparent';
        
        const innerMargin = 5;
        this.ctx.fillStyle = card.isCovered ? '#555555' : this.getCardColor(card.type);
        this.ctx.fillRect(
            card.x + innerMargin, 
            card.y + innerMargin, 
            card.width - innerMargin * 2, 
            card.height - innerMargin * 2
        );

        // 绘制图案文字(代替真实图案)
        this.ctx.fillStyle = card.isCovered ? '#aaaaaa' : '#333333';
        this.ctx.font = 'bold 20px Arial';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText(
            card.type.toString(), 
            card.x + card.width / 2, 
            card.y + card.height / 2
        );

        // 如果被遮挡，绘制半透明黑底
        if (card.isCovered) {
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            this.ctx.fillRect(card.x, card.y, card.width, card.height);
        }

        this.ctx.restore();
    }

    private drawSlot(slotCards: ICard[]) {
        const slotWidth = GAME_CONFIG.MAX_SLOT_COUNT * (this.cardWidth + 2) + 10;
        const slotHeight = this.cardHeight + 10;
        const startX = (this.screenWidth - slotWidth) / 2;
        
        // 绘制槽位底框
        this.ctx.fillStyle = 'rgba(139, 69, 19, 0.2)'; // 浅棕色半透明
        this.ctx.fillRect(startX, this.slotY - 5, slotWidth, slotHeight);
        
        this.ctx.strokeStyle = '#8B4513';
        this.ctx.lineWidth = 2;
        this.ctx.strokeRect(startX, this.slotY - 5, slotWidth, slotHeight);

        // 绘制槽位内的卡牌
        // 按实际排序后的索引渲染位置
        slotCards.forEach((card, index) => {
            const displayX = startX + 5 + index * (this.cardWidth + 2);
            const displayY = this.slotY;
            
            // 创建一个临时对象用于渲染
            const renderCard: ICard = {
                ...card,
                x: displayX,
                y: displayY,
                isCovered: false // 槽位内的卡牌绝不被遮挡
            };
            this.drawCard(renderCard);
        });
    }

    private drawUI() {
        this.ctx.fillStyle = '#333';
        this.ctx.font = '20px Arial';
        this.ctx.textAlign = 'left';
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(`状态: ${this.gameManager.getState()}`, 10, 30);
    }
}
