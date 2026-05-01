/**
 * 数组工具函数集合
 */
export class ArrayUtils {
    /**
     * Fisher-Yates 洗牌算法，返回新的打乱数组
     * @param arr 输入数组
     * @returns 打乱后的新数组
     */
    public static shuffle<T>(arr: T[]): T[] {
        const result = [...arr];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }

    /**
     * 生成指定范围内的随机整数 [min, max]
     * @param min 最小值
     * @param max 最大值
     * @returns 随机整数
     */
    public static randomInt(min: number, max: number): number {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    /**
     * 从数组中随机选取 N 个元素
     * @param arr 源数组
     * @param count 选取数量
     * @returns 选取的元素数组
     */
    public static randomPick<T>(arr: T[], count: number): T[] {
        const shuffled = ArrayUtils.shuffle(arr);
        return shuffled.slice(0, Math.min(count, arr.length));
    }

    /**
     * 将一维数组按指定大小分组为二维数组
     * @param arr 源数组
     * @param size 每组大小
     * @returns 二维数组
     */
    public static chunk<T>(arr: T[], size: number): T[][] {
        const result: T[][] = [];
        for (let i = 0; i < arr.length; i += size) {
            result.push(arr.slice(i, i + size));
        }
        return result;
    }
}

/**
 * 微信小游戏适配工具
 * 统一封装小游戏原生 API，方便跨引擎使用
 */
export class WechatUtils {
    /**
     * 设置帧率
     * @param fps 目标帧率
     */
    public static setPreferredFramesPerSecond(fps: number): void {
        if (typeof wx !== 'undefined' && wx.setPreferredFramesPerSecond) {
            wx.setPreferredFramesPerSecond(fps);
        }
    }

    /**
     * 显示模态对话框
     * @param title 标题
     * @param content 内容
     * @param showCancel 是否显示取消按钮
     * @param onConfirm 点击确定后的回调
     */
    public static showModal(title: string, content: string, showCancel: boolean = false, onConfirm?: () => void): void {
        if (typeof wx !== 'undefined' && wx.showModal) {
            wx.showModal({
                title,
                content,
                showCancel,
                success: (res: any) => {
                    if (res.confirm && onConfirm) {
                        onConfirm();
                    }
                }
            });
        } else {
            const result = confirm(`${title}\n${content}`);
            if (result && onConfirm) {
                onConfirm();
            }
        }
    }

    /**
     * 震动反馈
     * @param type 震动类型
     */
    public static vibrate(type: 'light' | 'medium' | 'heavy' = 'light'): void {
        if (typeof wx !== 'undefined') {
            if (type === 'light' && wx.vibrateShort) {
                wx.vibrateShort({ type: 'light' } as any);
            } else if (wx.vibrateLong) {
                wx.vibrateLong();
            }
        }
    }

    /**
     * 设置分享信息
     * @param title 分享标题
     * @param imageUrl 分享图片 URL
     */
    public static setShareInfo(title: string, imageUrl?: string): void {
        if (typeof wx !== 'undefined' && wx.showShareMenu) {
            wx.showShareMenu({ withShareTicket: true });
            if (wx.onShareAppMessage) {
                wx.onShareAppMessage(() => ({
                    title,
                    imageUrl,
                }));
            }
        }
    }

    /**
     * 获取微信存储数据
     * @param key 存储键名
     * @returns 存储的值，不存在则返回 null
     */
    public static getStorage<T>(key: string): T | null {
        try {
            if (typeof wx !== 'undefined' && wx.getStorageSync) {
                return wx.getStorageSync(key) as T;
            }
        } catch (e) {
            console.error('getStorage error:', e);
        }
        return null;
    }

    /**
     * 设置微信存储数据
     * @param key 存储键名
     * @param value 存储值
     */
    public static setStorage<T>(key: string, value: T): void {
        try {
            if (typeof wx !== 'undefined' && wx.setStorageSync) {
                wx.setStorageSync(key, value);
            }
        } catch (e) {
            console.error('setStorage error:', e);
        }
    }

    /**
     * 获取系统信息，包含安全区域 (safeArea)
     * 用于处理全面屏（刘海屏）适配
     */
    public static getSystemInfo(): any {
        if (typeof wx !== 'undefined' && wx.getSystemInfoSync) {
            return wx.getSystemInfoSync();
        }
        // 非微信环境下的降级处理
        return {
            screenWidth: window.innerWidth,
            screenHeight: window.innerHeight,
            safeArea: {
                top: 0,
                left: 0,
                right: window.innerWidth,
                bottom: window.innerHeight,
                width: window.innerWidth,
                height: window.innerHeight
            }
        };
    }
}
