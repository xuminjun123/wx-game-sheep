import { ChallengeMode, IChallengeState } from '../utils/types';

/**
 * 挑战管理器 - 统一管理限时模式与限步模式的挑战状态
 * 负责倒计时计时、步数追踪、冻结暂停等核心逻辑
 * 作为纯业务层，不依赖任何渲染引擎 API
 */
export class ChallengeManager {
    /** 当前挑战状态 */
    private state: IChallengeState = {
        mode: ChallengeMode.NONE,
        timeRemaining: 0,
        stepsRemaining: 0,
        isFrozen: false,
        freezeEndAt: 0,
    };

    /** setInterval 定时器引用 */
    private timerId: any = null;

    /** 每秒触发的回调，用于通知外部 UI 更新 */
    private onTick?: (state: IChallengeState) => void;

    /** 倒计时或步数耗尽时的回调 */
    private onExpire?: () => void;

    /** 关卡开始时间戳（毫秒），用于计算已用时间 */
    private levelStartTime: number = 0;

    /**
     * 启动限时挑战模式
     * 设置倒计时秒数，每秒触发 onTick 回调，倒计时归零时触发 onExpire
     * @param seconds 倒计时总秒数
     * @param onTick 每秒触发的回调，传入当前挑战状态
     * @param onExpire 倒计时归零时触发的回调
     */
    public startTimedChallenge(
        seconds: number,
        onTick: (state: IChallengeState) => void,
        onExpire: () => void
    ): void {
        this.stop();

        this.state.mode = ChallengeMode.TIMED;
        this.state.timeRemaining = seconds;
        this.state.stepsRemaining = 0;
        this.state.isFrozen = false;
        this.state.freezeEndAt = 0;

        this.onTick = onTick;
        this.onExpire = onExpire;
        this.levelStartTime = Date.now();

        this.startTimer();
    }

    /**
     * 启动限步挑战模式
     * 设置总步数，每次玩家操作卡牌时调用 decrementStep 扣减步数
     * @param steps 总步数
     * @param onExpire 步数耗尽时触发的回调
     */
    public startSteppedChallenge(steps: number, onExpire: () => void): void {
        this.stop();

        this.state.mode = ChallengeMode.STEPPED;
        this.state.timeRemaining = 0;
        this.state.stepsRemaining = steps;
        this.state.isFrozen = false;
        this.state.freezeEndAt = 0;

        this.onExpire = onExpire;
        this.levelStartTime = Date.now();
    }

    /**
     * 扣减一步
     * 仅在限步模式下生效，步数减至 0 时触发过期回调
     * @returns 步数是否已耗尽（true 表示步数归零）
     */
    public decrementStep(): boolean {
        if (this.state.mode !== ChallengeMode.STEPPED) return false;
        if (this.state.stepsRemaining <= 0) return false;

        this.state.stepsRemaining--;

        if (this.state.stepsRemaining <= 0) {
            this.state.stepsRemaining = 0;
            this.onExpire?.();
            return true;
        }

        return false;
    }

    /**
     * 冻结倒计时指定秒数
     * 暂停限时模式的倒计时，冻结结束后自动恢复
     * @param seconds 冻结持续秒数
     */
    public freeze(seconds: number): void {
        if (this.state.mode !== ChallengeMode.TIMED) return;

        this.state.isFrozen = true;
        this.state.freezeEndAt = Date.now() + seconds * 1000;
    }

    /**
     * 暂停挑战倒计时
     * 清除定时器，但不改变当前状态数据
     */
    public pause(): void {
        this.clearTimer();
    }

    /**
     * 恢复挑战倒计时
     * 仅在限时模式且未被冻结时重新启动定时器
     */
    public resume(): void {
        if (this.state.mode !== ChallengeMode.TIMED) return;
        if (this.state.isFrozen) return;

        this.startTimer();
    }

    /**
     * 停止挑战并重置状态
     * 清除定时器，将模式重置为 NONE
     */
    public stop(): void {
        this.clearTimer();

        this.state.mode = ChallengeMode.NONE;
        this.state.timeRemaining = 0;
        this.state.stepsRemaining = 0;
        this.state.isFrozen = false;
        this.state.freezeEndAt = 0;

        this.onTick = undefined;
        this.onExpire = undefined;
    }

    /**
     * 重置挑战管理器（等同于 stop）
     */
    public reset(): void {
        this.stop();
    }

    /**
     * 获取当前挑战状态的副本
     * @returns 当前挑战状态的浅拷贝
     */
    public getState(): IChallengeState {
        return { ...this.state };
    }

    /**
     * 获取从关卡开始至今的已用时间
     * @returns 已用时间（秒）
     */
    public getElapsedTime(): number {
        return (Date.now() - this.levelStartTime) / 1000;
    }

    /**
     * 判断当前挑战是否处于激活状态
     * @returns 模式不为 NONE 时返回 true
     */
    public isActive(): boolean {
        return this.state.mode !== ChallengeMode.NONE;
    }

    /**
     * 启动内部定时器
     * 每秒检查冻结状态并递减剩余时间
     */
    private startTimer(): void {
        this.clearTimer();

        this.timerId = setInterval(() => {
            if (this.state.isFrozen) {
                if (Date.now() >= this.state.freezeEndAt) {
                    this.state.isFrozen = false;
                    this.state.freezeEndAt = 0;
                }
                this.onTick?.({ ...this.state });
                return;
            }

            if (this.state.mode === ChallengeMode.TIMED) {
                this.state.timeRemaining--;

                if (this.state.timeRemaining <= 0) {
                    this.state.timeRemaining = 0;
                    this.clearTimer();
                    this.onTick?.({ ...this.state });
                    this.onExpire?.();
                    return;
                }
            }

            this.onTick?.({ ...this.state });
        }, 1000);
    }

    /**
     * 清除内部定时器
     */
    private clearTimer(): void {
        if (this.timerId !== null) {
            clearInterval(this.timerId);
            this.timerId = null;
        }
    }
}
