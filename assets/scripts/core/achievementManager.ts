import { AchievementType, IAchievementRecord } from '../utils/types';
import { WechatUtils } from '../utils/helpers';

/**
 * 成就管理器
 * 负责玩家成就的解锁判定、运行时计数和持久化存储
 */
export class AchievementManager {
    private records: Map<AchievementType, IAchievementRecord> = new Map();
    private readonly STORAGE_KEY = 'achievements';
    private onUnlock?: (type: AchievementType) => void;

    private tripleMatchCount: number = 0;
    private winStreak: number = 0;
    private propsUsedThisLevel: boolean = false;
    private levelStartTime: number = 0;

    /**
     * 构造函数，从本地存储加载成就数据并初始化未存储的成就类型
     */
    constructor() {
        this.loadFromStorage();
        const allTypes: AchievementType[] = [
            AchievementType.FIRST_CLEAR,
            AchievementType.TRIPLE_MATCH_10,
            AchievementType.WIN_STREAK_3,
            AchievementType.SPEED_CLEAR,
            AchievementType.NO_PROP_CLEAR,
        ];
        for (const type of allTypes) {
            if (!this.records.has(type)) {
                this.records.set(type, { type, unlocked: false, unlockedAt: 0 });
            }
        }
    }

    /**
     * 设置成就解锁时的通知回调
     * @param callback 解锁回调函数，参数为成就类型
     */
    public setOnUnlock(callback: (type: AchievementType) => void): void {
        this.onUnlock = callback;
    }

    /**
     * 尝试解锁指定成就
     * @param type 成就类型
     * @returns 是否为新解锁（之前未解锁）
     */
    public unlock(type: AchievementType): boolean {
        const record = this.records.get(type);
        if (!record || record.unlocked) return false;
        record.unlocked = true;
        record.unlockedAt = Date.now();
        this.saveToStorage();
        this.onUnlock?.(type);
        return true;
    }

    /**
     * 查询指定成就是否已解锁
     * @param type 成就类型
     * @returns 是否已解锁
     */
    public isUnlocked(type: AchievementType): boolean {
        return this.records.get(type)?.unlocked ?? false;
    }

    /**
     * 获取所有成就记录
     * @returns 成就记录数组
     */
    public getAll(): IAchievementRecord[] {
        return Array.from(this.records.values());
    }

    /**
     * 累加三消次数，满足条件时自动解锁累计三消成就
     */
    public incrementTripleMatch(): void {
        this.tripleMatchCount++;
        if (this.tripleMatchCount >= 10) {
            this.unlock(AchievementType.TRIPLE_MATCH_10);
        }
    }

    /**
     * 记录一次通关，根据条件解锁对应成就
     * @param clearTimeSeconds 通关用时（秒）
     * @param usedProps 本关是否使用了道具
     */
    public recordWin(clearTimeSeconds: number, usedProps: boolean): void {
        this.winStreak++;
        this.unlock(AchievementType.FIRST_CLEAR);
        if (this.winStreak >= 3) {
            this.unlock(AchievementType.WIN_STREAK_3);
        }
        if (clearTimeSeconds <= 60) {
            this.unlock(AchievementType.SPEED_CLEAR);
        }
        if (!usedProps) {
            this.unlock(AchievementType.NO_PROP_CLEAR);
        }
    }

    /**
     * 记录一次失败，重置连胜和道具使用标记
     */
    public recordFail(): void {
        this.winStreak = 0;
        this.propsUsedThisLevel = false;
    }

    /**
     * 标记当前关卡使用了道具
     */
    public recordPropUsed(): void {
        this.propsUsedThisLevel = true;
    }

    /**
     * 重置当前关卡运行时状态，准备新关卡开始
     */
    public resetLevel(): void {
        this.propsUsedThisLevel = false;
        this.levelStartTime = Date.now();
    }

    /**
     * 从微信本地存储加载成就数据
     */
    private loadFromStorage(): void {
        const data = WechatUtils.getStorage<IAchievementRecord[]>(this.STORAGE_KEY);
        if (Array.isArray(data)) {
            for (const record of data) {
                this.records.set(record.type, record);
            }
        }
    }

    /**
     * 将当前成就数据持久化到微信本地存储
     */
    private saveToStorage(): void {
        const data = Array.from(this.records.values());
        WechatUtils.setStorage(this.STORAGE_KEY, data);
    }
}
