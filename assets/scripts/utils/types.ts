/**
 * 卡牌类型枚举 - 定义游戏中所有可用的图案类型
 */
export enum CardType {
    SHEEP = 1,
    GRASS = 2,
    WOLF = 3,
    CARROT = 4,
    FLOWER = 5,
    TREE = 6,
    CLOUD = 7,
    SUN = 8,
    MOON = 9,
    STAR = 10,
    HEART = 11,
    DIAMOND = 12,
    BELL = 13,
    FIRE = 14,
    LEAF = 15,
    SNOW = 16,
    COIN = 17,
    CROWN = 18,
    GIFT = 19,
    MUSHROOM = 20,
}

/**
 * 卡牌状态枚举
 */
export enum CardState {
    /** 在地图上 */
    MAP = 'map',
    /** 在槽位中 */
    SLOT = 'slot',
    /** 在暂存区 */
    TEMP = 'temp',
    /** 已消除 */
    REMOVED = 'removed',
}

/**
 * 游戏状态枚举
 */
export enum GameState {
    /** 初始化 */
    INIT = 'init',
    /** 游戏中 */
    PLAYING = 'playing',
    /** 消除动画播放中 */
    MATCHING = 'matching',
    /** 胜利 */
    SUCCESS = 'success',
    /** 失败 */
    FAILED = 'failed',
}

/**
 * 卡牌实例接口
 */
export interface ICard {
    /** 唯一标识 */
    uuid: string;
    /** 卡牌图案类型 */
    type: CardType;
    /** 所在层级 (层级越高越靠前) */
    layer: number;
    /** 地图坐标 x */
    x: number;
    /** 地图坐标 y */
    y: number;
    /** 卡牌宽度 */
    width: number;
    /** 卡牌高度 */
    height: number;
    /** 是否被上层遮挡 */
    isCovered: boolean;
    /** 当前状态 */
    state: CardState;
    /** 在槽位中的索引位置 */
    slotIndex: number;
}

/**
 * 卡牌尺寸配置
 */
export interface ICardSize {
    width: number;
    height: number;
}

/**
 * 关卡配置
 */
export interface ILevelConfig {
    /** 关卡编号 */
    level: number;
    /** 卡牌种类数量 */
    cardTypeCount: number;
    /** 每种卡牌的数量 (必须为 3 的倍数) */
    cardsPerType: number;
    /** 最大层级数 */
    maxLayer: number;
    /** 地图列数 */
    cols: number;
    /** 地图行数 */
    rows: number;
}

/**
 * 道具类型枚举
 */
export enum PropType {
    /** 洗牌 - 打乱场上未遮挡的卡牌 */
    SHUFFLE = 'shuffle',
    /** 撤回 - 将最后放入槽位的卡牌退回 */
    UNDO = 'undo',
    /** 移出 - 将槽位最后 3 张卡牌移出暂存 */
    REMOVE = 'remove',
}

/**
 * 游戏全局配置
 */
export const GAME_CONFIG = {
    /** 槽位最大数量 */
    MAX_SLOT_COUNT: 7,
    /** 消除所需相同卡牌数 */
    MATCH_COUNT: 3,
    /** 卡牌尺寸 */
    CARD_SIZE: { width: 80, height: 90 } as ICardSize,
    /** 卡牌层级间距 */
    LAYER_OFFSET: { x: 2, y: 2 },
};

/**
 * UI 渲染配置
 */
export const UI_CONFIG = {
    /** 颜色配置 */
    COLORS: {
        BG_GRADIENT: ['#e0f7fa', '#80deea'],
        CARD_WHITE: '#ffffff',
        CARD_COVERED: '#9e9e9e',
        CARD_BORDER: '#e0e0e0',
        CARD_BORDER_COVERED: '#757575',
        SLOT_BG: 'rgba(139, 69, 19, 0.2)',
        SLOT_BORDER: '#8B4513',
        TEMP_BG: 'rgba(70, 130, 180, 0.2)',
        TEMP_BORDER: '#4682B4',
        BTN_PRIMARY: '#4CAF50',
        BTN_TEXT: '#FFFFFF',
    },
    /** 尺寸与半径 */
    RADII: {
        CARD: 8,
        BUTTON: 5,
    },
};
