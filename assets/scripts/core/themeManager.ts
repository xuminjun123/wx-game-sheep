import { IThemeConfig, CardType } from '../utils/types';

/**
 * 主题管理器 - 管理游戏中多套卡牌主题
 * 根据关卡编号自动切换主题，提供主题查询能力
 */
export class ThemeManager {

    /** 所有可用主题配置 */
    private static readonly THEMES: IThemeConfig[] = [
        {
            id: 'grassland',
            name: '草原',
            bgColors: ['#e0f7fa', '#80deea'],
            cardColorMap: {
                [CardType.SHEEP]: '#FFB6C1',
                [CardType.GRASS]: '#90EE90',
                [CardType.WOLF]: '#D2691E',
                [CardType.CARROT]: '#FF8C00',
                [CardType.FLOWER]: '#FF69B4',
                [CardType.TREE]: '#228B22',
                [CardType.CLOUD]: '#B0C4DE',
                [CardType.SUN]: '#FFD700',
                [CardType.MOON]: '#F0E68C',
                [CardType.STAR]: '#FFFACD',
                [CardType.HEART]: '#FF6B6B',
                [CardType.DIAMOND]: '#87CEEB',
                [CardType.BELL]: '#DAA520',
                [CardType.FIRE]: '#FF4500',
                [CardType.LEAF]: '#32CD32',
                [CardType.SNOW]: '#F0F8FF',
                [CardType.COIN]: '#FFD700',
                [CardType.CROWN]: '#FFA500',
                [CardType.GIFT]: '#FF69B4',
                [CardType.MUSHROOM]: '#CD853F',
            },
        },
        {
            id: 'forest',
            name: '森林',
            bgColors: ['#1b5e20', '#4caf50'],
            cardColorMap: {
                [CardType.SHEEP]: '#FFF8DC',
                [CardType.GRASS]: '#7CFC00',
                [CardType.WOLF]: '#8B4513',
                [CardType.CARROT]: '#FF6347',
                [CardType.FLOWER]: '#DA70D6',
                [CardType.TREE]: '#006400',
                [CardType.CLOUD]: '#778899',
                [CardType.SUN]: '#FFA07A',
                [CardType.MOON]: '#E6E6FA',
                [CardType.STAR]: '#FFFF00',
                [CardType.HEART]: '#DC143C',
                [CardType.DIAMOND]: '#48D1CC',
                [CardType.BELL]: '#B8860B',
                [CardType.FIRE]: '#FF6347',
                [CardType.LEAF]: '#556B2F',
                [CardType.SNOW]: '#E0FFFF',
                [CardType.COIN]: '#DAA520',
                [CardType.CROWN]: '#FFD700',
                [CardType.GIFT]: '#BA55D3',
                [CardType.MUSHROOM]: '#A0522D',
            },
        },
        {
            id: 'starry',
            name: '星空',
            bgColors: ['#0d1b2a', '#1b2838'],
            cardColorMap: {
                [CardType.SHEEP]: '#E8E8E8',
                [CardType.GRASS]: '#00FF7F',
                [CardType.WOLF]: '#708090',
                [CardType.CARROT]: '#FF7F50',
                [CardType.FLOWER]: '#EE82EE',
                [CardType.TREE]: '#2E8B57',
                [CardType.CLOUD]: '#6A5ACD',
                [CardType.SUN]: '#FFDAB9',
                [CardType.MOON]: '#FFFACD',
                [CardType.STAR]: '#FFE4B5',
                [CardType.HEART]: '#FF1493',
                [CardType.DIAMOND]: '#00CED1',
                [CardType.BELL]: '#F4A460',
                [CardType.FIRE]: '#FF4500',
                [CardType.LEAF]: '#3CB371',
                [CardType.SNOW]: '#F5F5F5',
                [CardType.COIN]: '#FFB900',
                [CardType.CROWN]: '#FFD700',
                [CardType.GIFT]: '#FF69B4',
                [CardType.MUSHROOM]: '#BC8F8F',
            },
        },
    ];

    /** 当前默认主题引用 */
    private defaultTheme: IThemeConfig;

    /**
     * 构造函数 - 初始化默认主题为第一个主题
     */
    constructor() {
        this.defaultTheme = ThemeManager.THEMES[0];
    }

    /**
     * 根据关卡编号获取对应主题
     * 使用取模轮换策略：(level - 1) % THEMES.length
     * @param level 关卡编号（从 1 开始）
     * @returns 对应的主题配置
     */
    public getThemeForLevel(level: number): IThemeConfig {
        const index = (level - 1) % ThemeManager.THEMES.length;
        return ThemeManager.THEMES[index];
    }

    /**
     * 根据主题 ID 查找主题配置
     * @param id 主题唯一标识
     * @returns 找到的主题配置，未找到返回 null
     */
    public getThemeById(id: string): IThemeConfig | null {
        return ThemeManager.THEMES.find(t => t.id === id) ?? null;
    }

    /**
     * 获取默认主题（第一个主题）
     * @returns 默认主题配置
     */
    public getDefaultTheme(): IThemeConfig {
        return this.defaultTheme;
    }
}
