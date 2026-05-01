import { ILevelConfig, IDifficultyRecord, ChallengeMode } from '../utils/types';
import { WechatUtils } from '../utils/helpers';

/**
 * 自适应难度管理器
 * 根据玩家历史表现动态调整关卡难度，保持游戏挑战性与趣味性的平衡
 */
export class DifficultyManager {
    /** 最近 N 条难度记录 */
    private records: IDifficultyRecord[] = [];
    /** 记录最大条数 */
    private MAX_RECORDS: number = 5;
    /** 本地存储键名 */
    private STORAGE_KEY: string = 'difficulty_records';

    /**
     * 构造函数，从本地存储加载历史难度记录
     */
    constructor() {
        this.loadFromStorage();
    }

    /**
     * 添加一条难度记录
     * 超出最大记录数时自动裁剪最早的记录，并持久化到本地存储
     * @param record 难度记录
     */
    public addRecord(record: IDifficultyRecord): void {
        this.records.push(record);
        if (this.records.length > this.MAX_RECORDS) {
            this.records = this.records.slice(this.records.length - this.MAX_RECORDS);
        }
        this.saveToStorage();
    }

    /**
     * 根据历史记录计算当前难度因子
     * 从最近的记录向前扫描：
     * - 连续失败每次 -0.1（最低 0.6）
     * - 连续快速通关（<=30 秒）每次 +0.1（最高 1.4）
     * @returns 难度因子，范围 [0.6, 1.4]
     */
    public getDifficultyFactor(): number {
        if (this.records.length === 0) {
            return 1.0;
        }

        let factor = 1.0;

        for (let i = this.records.length - 1; i >= 0; i--) {
            const r = this.records[i];
            if (!r.success) {
                factor -= 0.1;
            } else if (r.clearTime > 0 && r.clearTime <= 30) {
                factor += 0.1;
            } else {
                break;
            }
        }

        return Math.max(0.6, Math.min(1.4, factor));
    }

    /**
     * 根据难度因子调整关卡基础配置
     * 对 cardTypeCount、maxLayer、cols、rows 应用难度因子并取整，
     * 保证最小值约束和卡牌总数为 3 的倍数，
     * 同时根据关卡编号分配主题与挑战模式
     * @param level 关卡编号
     * @param baseConfig 基础关卡配置
     * @returns 调整后的关卡配置
     */
    public getAdjustedConfig(level: number, baseConfig: ILevelConfig): ILevelConfig {
        const factor = this.getDifficultyFactor();
        const config = { ...baseConfig, level };

        config.cardTypeCount = Math.max(3, Math.round(baseConfig.cardTypeCount * factor));
        config.maxLayer = Math.max(2, Math.round(baseConfig.maxLayer * factor));
        config.cols = Math.max(3, Math.round(baseConfig.cols * factor));
        config.rows = Math.max(2, Math.round(baseConfig.rows * factor));

        const totalCards = config.cardTypeCount * config.cardsPerType;
        if (totalCards % 3 !== 0) {
            const diff = totalCards % 3;
            const adjusted = config.cardTypeCount - diff;
            config.cardTypeCount = Math.max(3, adjusted);
            if ((config.cardTypeCount * config.cardsPerType) % 3 !== 0) {
                config.cardTypeCount = Math.max(3, config.cardTypeCount + 1);
            }
        }

        const themes = ['grassland', 'forest', 'starry'];
        config.themeId = themes[(level - 1) % themes.length];

        const challengePattern: Array<{ mode: ChallengeMode; timeLimit?: number; stepLimit?: number }> = [
            { mode: ChallengeMode.NONE },
            { mode: ChallengeMode.TIMED, timeLimit: 120 },
            { mode: ChallengeMode.STEPPED, stepLimit: 50 },
            { mode: ChallengeMode.TIMED, timeLimit: 90 },
        ];
        const challenge = challengePattern[(level - 1) % challengePattern.length];
        config.challengeMode = challenge.mode;
        config.timeLimit = challenge.timeLimit;
        config.stepLimit = challenge.stepLimit;

        return config;
    }

    /**
     * 获取当前难度记录列表的副本
     * @returns 难度记录数组
     */
    public getRecords(): IDifficultyRecord[] {
        return [...this.records];
    }

    /**
     * 清除所有难度记录并删除本地存储
     */
    public clearRecords(): void {
        this.records = [];
        WechatUtils.setStorage(this.STORAGE_KEY, []);
    }

    /**
     * 从本地存储加载难度记录
     */
    private loadFromStorage(): void {
        const stored = WechatUtils.getStorage<IDifficultyRecord[]>(this.STORAGE_KEY);
        if (Array.isArray(stored)) {
            this.records = stored.slice(-this.MAX_RECORDS);
        }
    }

    /**
     * 将当前难度记录持久化到本地存储
     */
    private saveToStorage(): void {
        WechatUtils.setStorage(this.STORAGE_KEY, this.records);
    }
}
