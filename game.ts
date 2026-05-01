import { GameManager } from './assets/scripts/core/gameManager';
import { GameScene } from './assets/scripts/ui/gameScene';
import { WechatUtils } from './assets/scripts/utils/helpers';
import { AchievementType } from './assets/scripts/utils/types';

class Main {
    private gameManager: GameManager;
    private gameScene: GameScene;

    constructor() {
        // 设置屏幕高帧率
        WechatUtils.setPreferredFramesPerSecond(60);
        
        // 允许转发分享
        WechatUtils.setShareInfo('来试试这关，看看你能不能过！', '');

        // 初始化核心逻辑
        this.gameManager = new GameManager();
        
        // 创建主画布
        const canvas = typeof wx !== 'undefined' ? wx.createCanvas() : document.createElement('canvas');

        // 初始化渲染层
        this.gameScene = new GameScene(this.gameManager, canvas);
        
        // 绑定状态回调处理胜负逻辑
        this.gameManager.registerCallbacks({
            onStateChange: (state) => {
                this.gameScene.render(); // 触发渲染
                if (state === 'success') {
                    const nextLevel = this.gameManager.getCurrentLevel() + 1;
                    WechatUtils.setStorage('saved_level', nextLevel);
                    WechatUtils.showModal('恭喜', '你通过了本关！', true, () => {
                        this.gameManager.startLevel(nextLevel);
                    });
                } else if (state === 'failed') {
                    WechatUtils.showModal('失败', this.gameManager.getFailureReason(), true, () => {
                        this.gameManager.startLevel(this.gameManager.getCurrentLevel());
                    });
                }
            },
            onChallengeTick: () => this.gameScene.render(),
            onAchievementUnlock: (type) => this.gameScene.showAchievementNotification(type),
            onCardsChange: () => this.gameScene.render(),
            onSlotsChange: () => this.gameScene.render()
        });

        // 开始关卡
        const savedLevel = WechatUtils.getStorage<number>('saved_level') || 1;
        this.gameManager.startLevel(savedLevel);
    }
}

// 启动游戏
new Main();
