import { ICard, CardType, CardState, ILevelConfig, GAME_CONFIG } from '../utils/types';
import { ArrayUtils } from '../utils/helpers';
import { DifficultyManager } from './difficultyManager';

/**
 * 全局难度管理器实例，负责根据玩家历史表现调整关卡配置
 */
const difficultyManager = new DifficultyManager();

/**
 * 生成唯一 ID
 * @returns 唯一标识字符串
 */
function generateUUID(): string {
    return 'card_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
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
 * 获取指定关卡的配置，经过自适应难度调整
 * @param level 关卡编号 (从 1 开始)
 * @returns 经过难度调整的关卡配置
 */
export function getLevelConfig(level: number): ILevelConfig {
    let baseConfig: ILevelConfig;

    if (level <= LEVEL_CONFIGS.length) {
        baseConfig = LEVEL_CONFIGS[level - 1];
    } else {
        const lastConfig = LEVEL_CONFIGS[LEVEL_CONFIGS.length - 1];
        baseConfig = {
            ...lastConfig,
            level,
            cardTypeCount: Math.min(lastConfig.cardTypeCount + (level - LEVEL_CONFIGS.length) * 2, 20),
            maxLayer: lastConfig.maxLayer + (level - LEVEL_CONFIGS.length) * 2,
            cols: lastConfig.cols + (level - LEVEL_CONFIGS.length),
            rows: lastConfig.rows + (level - LEVEL_CONFIGS.length),
        };
    }

    return difficultyManager.getAdjustedConfig(level, baseConfig);
}

/**
 * 获取全局难度管理器实例，供 GameManager 记录关卡表现
 * @returns DifficultyManager 实例
 */
export function getDifficultyManager(): DifficultyManager {
    return difficultyManager;
}

/**
 * 按权重随机选取一个层级，低层概率更高
 * @param maxLayer 最大层级数
 * @param layerCount 各层级已分配卡牌计数
 * @param layerCapacity 每层平均容量上限
 * @returns 选中的层级编号
 */
function pickWeightedLayer(maxLayer: number, layerCount: Map<number, number>, layerCapacity: number): number {
    const weights: number[] = [];
    let totalWeight = 0;

    for (let l = 0; l < maxLayer; l++) {
        const w = Math.max(1, (maxLayer - l) * 2 - (layerCount.get(l)! / layerCapacity) * (maxLayer - l));
        weights.push(w);
        totalWeight += w;
    }

    let rand = Math.random() * totalWeight;
    for (let l = 0; l < maxLayer; l++) {
        rand -= weights[l];
        if (rand <= 0) return l;
    }

    return maxLayer - 1;
}

/**
 * 生成关卡卡牌数据
 * 确保总数为 3 的倍数，随机分布在不同层级
 * @param config 关卡配置（经过难度调整）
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

    const shuffledTypes = ArrayUtils.shuffle(typePool);

    const { width, height } = GAME_CONFIG.CARD_SIZE;
    const offsetX = GAME_CONFIG.LAYER_OFFSET.x;
    const offsetY = GAME_CONFIG.LAYER_OFFSET.y;

    const cards: ICard[] = [];

    const layerCapacity = Math.ceil(shuffledTypes.length / config.maxLayer);

    const layerCount = new Map<number, number>();
    for (let l = 0; l < config.maxLayer; l++) layerCount.set(l, 0);

    for (let i = 0; i < shuffledTypes.length; i++) {
        const layer = pickWeightedLayer(config.maxLayer, layerCount, layerCapacity);
        layerCount.set(layer, layerCount.get(layer)! + 1);

        const col = i % config.cols;
        const row = Math.floor(i / config.cols) % config.rows;

        const randomOffsetX = (Math.random() - 0.5) * 10;
        const randomOffsetY = (Math.random() - 0.5) * 10;

        cards.push({
            uuid: generateUUID(),
            type: shuffledTypes[i],
            layer,
            x: col * width + layer * offsetX + randomOffsetX,
            y: row * height + layer * offsetY + randomOffsetY,
            width,
            height,
            isCovered: false,
            state: CardState.MAP,
            slotIndex: -1,
            highlighted: false,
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
    const types = ArrayUtils.shuffle(uncovedCards.map(c => c.type));

    uncovedCards.forEach((card, index) => {
        card.type = types[index];
    });
}
