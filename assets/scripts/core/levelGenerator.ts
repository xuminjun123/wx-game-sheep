import { ICard, CardType, CardState, ILevelConfig, GAME_CONFIG } from '../utils/types';

/**
 * 生成唯一 ID
 * @returns 唯一标识字符串
 */
function generateUUID(): string {
    return 'card_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
}

/**
 * Fisher-Yates 洗牌算法
 * @param arr 待洗牌数组
 * @returns 洗牌后的新数组
 */
function shuffleArray<T>(arr: T[]): T[] {
    const result = [...arr];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

/**
 * 预定义关卡配置
 * 第一关简单，第二关开始难度骤增 (模仿"羊了个羊"的设计)
 */
export const LEVEL_CONFIGS: ILevelConfig[] = [
    { level: 1, cardTypeCount: 5, cardsPerType: 6, maxLayer: 3, cols: 5, rows: 4 },
    { level: 2, cardTypeCount: 15, cardsPerType: 6, maxLayer: 8, cols: 7, rows: 6 },
    { level: 3, cardTypeCount: 18, cardsPerType: 6, maxLayer: 10, cols: 8, rows: 7 },
    { level: 4, cardTypeCount: 20, cardsPerType: 6, maxLayer: 12, cols: 9, rows: 8 },
];

/**
 * 获取指定关卡的配置
 * @param level 关卡编号 (从 1 开始)
 * @returns 关卡配置
 */
export function getLevelConfig(level: number): ILevelConfig {
    if (level <= LEVEL_CONFIGS.length) {
        return LEVEL_CONFIGS[level - 1];
    }

    const lastConfig = LEVEL_CONFIGS[LEVEL_CONFIGS.length - 1];
    return {
        ...lastConfig,
        level,
        cardTypeCount: Math.min(lastConfig.cardTypeCount + (level - LEVEL_CONFIGS.length) * 2, 20),
        maxLayer: lastConfig.maxLayer + (level - LEVEL_CONFIGS.length) * 2,
        cols: lastConfig.cols + (level - LEVEL_CONFIGS.length),
        rows: lastConfig.rows + (level - LEVEL_CONFIGS.length),
    };
}

/**
 * 生成关卡卡牌数据
 * 确保总数为 3 的倍数，随机分布在不同层级
 * @param config 关卡配置
 * @returns 生成的卡牌数组
 */
export function generateLevel(config: ILevelConfig): ICard[] {
    const totalCards = config.cardTypeCount * config.cardsPerType;

    if (totalCards % 3 !== 0) {
        throw new Error(`卡牌总数必须为 3 的倍数，当前: ${totalCards}`);
    }

    const availableTypes = Object.values(CardType)
        .filter((v): v is CardType => typeof v === 'number')
        .slice(0, config.cardTypeCount);

    const typePool: CardType[] = [];
    for (const type of availableTypes) {
        for (let i = 0; i < config.cardsPerType; i++) {
            typePool.push(type);
        }
    }

    const shuffledTypes = shuffleArray(typePool);

    const { width, height } = GAME_CONFIG.CARD_SIZE;
    const offsetX = GAME_CONFIG.LAYER_OFFSET.x;
    const offsetY = GAME_CONFIG.LAYER_OFFSET.y;

    const cards: ICard[] = [];

    for (let i = 0; i < shuffledTypes.length; i++) {
        const layer = i % config.maxLayer;
        const posInLayer = Math.floor(i / config.maxLayer);
        const col = posInLayer % config.cols;
        const row = Math.floor(posInLayer / config.cols);

        cards.push({
            uuid: generateUUID(),
            type: shuffledTypes[i],
            layer,
            x: col * width + layer * offsetX,
            y: row * height + layer * offsetY,
            width,
            height,
            isCovered: false,
            state: CardState.MAP,
            slotIndex: -1,
        });
    }

    return cards;
}

/**
 * 对场上未遮挡的卡牌进行洗牌（道具功能）
 * 只打乱未被遮挡的卡牌的 type，位置保持不变
 * @param cards 场上所有卡牌
 */
export function shuffleUncovedCards(cards: ICard[]): void {
    const uncovedCards = cards.filter(c => c.state === CardState.MAP && !c.isCovered);
    const types = shuffleArray(uncovedCards.map(c => c.type));

    uncovedCards.forEach((card, index) => {
        card.type = types[index];
    });
}
