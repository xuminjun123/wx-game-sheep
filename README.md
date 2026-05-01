# wx-game (类似羊了个羊)

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 生成到 dist
npm run build

# 3. 微信开发者工具
将项目导入到微信开发者工具，勾选"使用 npm 模块"。执行完上述步骤后，
把游戏入口改为 dist/game.js：
在 app.json / game.json 或 main 字段处配置，或在微信开发者工具的详情-本地设置中，
将"入口"更改为 dist/game.js。
```

## 开发流程
- 核心逻辑层：assets/scripts/core/ (引擎无关)
- 渲染与 UI 层：assets/scripts/ui/ (基于原生 Canvas 2D)
- 工具与类型：assets/scripts/utils/ (复用类型与微信封装)
- TypeScript 编译产物：dist/

## 游戏入口
编译后入口文件：dist/game.js
配置文件路径：game.json、project.config.json
