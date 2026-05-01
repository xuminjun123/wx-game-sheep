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
    /** 是否处于高亮状态（提示道具） */
    highlighted?: boolean;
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
    /** 主题 ID（可选） */
    themeId?: string;
    /** 挑战模式（可选） */
    challengeMode?: ChallengeMode;
    /** 限时秒数（限时模式） */
    timeLimit?: number;
    /** 限步步数（限步模式） */
    stepLimit?: number;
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
    /** 提示 - 高亮场上 3 张同类型未遮挡卡牌 */
    HINT = 'hint',
    /** 冻结 - 暂停限时关卡倒计时 5 秒 */
    FREEZE = 'freeze',
}

/**
 * 挑战模式枚举
 */
export enum ChallengeMode {
    /** 无挑战 */
    NONE = 'none',
    /** 限时模式 */
    TIMED = 'timed',
    /** 限步模式 */
    STEPPED = 'stepped',
}

/**
 * 挑战状态接口
 */
export interface IChallengeState {
    /** 当前挑战模式 */
    mode: ChallengeMode;
    /** 剩余秒数（限时模式） */
    timeRemaining: number;
    /** 剩余步数（限步模式） */
    stepsRemaining: number;
    /** 是否处于冻结状态 */
    isFrozen: boolean;
    /** 冻结结束时间戳（毫秒） */
    freezeEndAt: number;
}

/**
 * 主题配置接口
 */
export interface IThemeConfig {
    /** 主题唯一标识 */
    id: string;
    /** 主题显示名称 */
    name: string;
    /** 背景渐变色（至少 2 个色值） */
    bgColors: [string, string];
    /** 卡牌内部区域颜色映射（CardType -> 颜色值） */
    cardColorMap: Record<number, string>;
}

/**
 * 成就类型枚举
 */
export enum AchievementType {
    /** 首次通关 */
    FIRST_CLEAR = 'first_clear',
    /** 累计三消 10 次 */
    TRIPLE_MATCH_10 = 'triple_match_10',
    /** 连续通关 3 关不失败 */
    WIN_STREAK_3 = 'win_streak_3',
    /** 在 60 秒内通关 */
    SPEED_CLEAR = 'speed_clear',
    /** 不使用任何道具通关 */
    NO_PROP_CLEAR = 'no_prop_clear',
}

/**
 * 成就记录接口
 */
export interface IAchievementRecord {
    /** 成就类型 */
    type: AchievementType;
    /** 是否已解锁 */
    unlocked: boolean;
    /** 解锁时间戳（毫秒），未解锁时为 0 */
    unlockedAt: number;
}

/**
 * 难度记录接口（单关表现）
 */
export interface IDifficultyRecord {
    /** 关卡编号 */
    level: number;
    /** 是否通关 */
    success: boolean;
    /** 通关用时（秒），失败时为 0 */
    clearTime: number;
    /** 是否使用了道具 */
    usedProps: boolean;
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
    /** 暂存区最大容量 */
    MAX_TEMP_COUNT: 3,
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
        SLOT_BG: 'rgba(255, 255, 255, 0.15)',
        SLOT_BORDER: 'rgba(255, 255, 255, 0.3)',
        TEMP_BG: 'rgba(255, 255, 255, 0.1)',
        TEMP_BORDER: 'rgba(255, 255, 255, 0.2)',
        BTN_PRIMARY: '#4CAF50',
        BTN_TEXT: '#FFFFFF',
    },
    /** 尺寸与半径 */
    RADII: {
        CARD: 10,
        BUTTON: 12,
        CONTAINER: 15,
    },
};
