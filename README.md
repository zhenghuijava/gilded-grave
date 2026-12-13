# GILDED GRAVE · 鎏金墓穴

![GILDED GRAVE](store/branding/capsule_main_616x353.png)

> 暗黑像素拉霸 × 三路自动战斗 Roguelite  
> 庄家总会赢？今晚，让死人也赢一次。

**在线试玩**：<https://zhenghuijava.github.io/gilded-grave/>

《鎏金墓穴》是一款完整可通关的单机 Roguelite。旋转 3×3 命运轮盘召唤守军，把九名守军布成三路防线，再用十二份血债契约把庄家逼下牌桌。游戏为简体中文界面，v1.0.0 已包含完整流程、局外成长、图鉴、成就与两种难度。

## 当前交付

- 完整 12 波契约，第 6、10、12 波为 Boss 战。
- 6 种守军、7 种敌人、24 件遗物、6 项永久传承、10 项本地成就。
- 3×3 轮盘、8 条双向结算赔线、霉运补偿、相邻微调、头奖与三星进化。
- 普通 / 血债两种难度，支持自动存档与继续游戏。
- Windows x64 免安装成品：`release/GILDED_GRAVE_1.0.0_win-x64.zip`。
- 可直接游玩的浏览器版本，以及 Electron 桌面封装。

## 运行游戏

### Windows 成品

1. 解压 `release/GILDED_GRAVE_1.0.0_win-x64.zip`。
2. 运行 `GILDED GRAVE.exe`。
3. 无需安装、无需管理员权限、无需联网。

成品为 Electron 桌面程序，最低建议分辨率 1280×720，推荐 1920×1080。

### 从源码运行

需要 Node.js 20 或更高版本。

```powershell
npm install
npm start
```

`npm start` 会启动 Electron 桌面版。其他启动方式：

```powershell
# 使用本机 Chrome/Edge 以独立应用窗口启动
npm run start:web

# 只启动本地静态服务器，然后手动打开 http://127.0.0.1:4173
npm run serve
```

Windows 下也可以双击 `start.cmd`。

## 操作

| 操作 | 按键 / 鼠标 |
| --- | --- |
| 旋转命运 | 鼠标点击拉杆，或 `Space` |
| 开始波次 | 点击“开始第 N 波”，或 `Enter` |
| 命运微调 | 点击“命运微调”，或 `N` |
| 守军换位 / 吞噬 | 拖动守军到空格 / 另一名守军 |
| 切换战斗速度 | `F` 或右上角速度按钮 |
| 暂停 | `Esc`、`P` 或右上角暂停按钮 |
| 奖励与进化快捷选择 | `1` / `2` / `3` |
| 全屏（桌面版） | `F11` 或 `Alt + Enter` |

## 玩法循环

1. **旋转召唤**：每次旋转有 8 条横、竖、斜赔线。三个相同符号连成一线，召唤对应守军。
2. **布阵与成长**：近战守军站前排，远程守军站后排。把守军拖到同类或异类守军身上，可吞噬升星并累积经验。
3. **选择进化**：3 星守军会在两条进化路径中选择一条，改变后半场的职责。
4. **守住金库**：三条路线同时接敌。守军自动攻击，金库生命归零则本局结束。
5. **收下遗物**：每两波选择一件遗物。普通、稀有与传说遗物会改变轮盘、经济、守军或金库规则。
6. **留下传承**：无论胜败都会获得灵魂，可用于永久强化下一份契约。

落空旋转会累积“霉运补偿”，满 3 次后下一次旋转必定连线。一次命中三条以上赔线会触发头奖，当次召唤的守军额外升阶。战斗中仍可旋转轮盘并调整阵型。

## 存档

- 浏览器版：使用 `localStorage`，键名为 `gilded_grave_run_v1`、`gilded_grave_meta_v1`、`gilded_grave_settings_v1`。
- 桌面版：数据保存在 Electron 用户目录，Windows 默认位于 `%APPDATA%\GILDED GRAVE`。
- 每波备战阶段自动保存。战斗中退出会回到本波开始前的备战状态。
- 游戏不包含联网、账号、遥测或云存档。卸载/删除用户目录前请自行备份。

## 项目结构

```text
gilded-grave/
├─ index.html              # 单一游戏页面
├─ css/style.css           # 全部界面样式与动效
├─ js/
│  ├─ data.js              # 波次、守军、遗物、传承、成就配置
│  ├─ game.js              # 轮盘、战斗模拟、存档与进度
│  ├─ ui.js                # 界面、弹窗、交互与提示
│  ├─ render.js            # 战场 Canvas 渲染
│  ├─ sprites.js           # 程序化像素立绘与图标
│  ├─ audio.js             # Web Audio 音乐与音效
│  └─ main.js              # 启动与主循环
├─ electron/main.js        # 桌面窗口、单实例与安全限制
├─ server.js               # 仅监听 127.0.0.1 的静态服务器
├─ build/icon.png          # 应用图标
├─ store/                  # Steam 页面文案、宣传图与截图
└─ .tmp/                   # 本地 QA 工具，不进入发行包
```

## 构建 Windows 成品

```powershell
npm run pack
Compress-Archive -Path release\win-unpacked\* `
  -DestinationPath release\GILDED_GRAVE_1.0.0_win-x64.zip -Force
```

`npm run pack` 使用 electron-builder 生成 `release/win-unpacked/`。发行包包含程序文件、字体许可证与运行说明；`.tmp`、测试脚本和原始字体压缩包不会进入应用包。

## 验证

先启动本地服务器：

```powershell
npm run serve
```

再运行自动化检查：

```powershell
node --check js\data.js
node .tmp\interaction-qa.mjs
node .tmp\release-qa.mjs
node .tmp\balance-node.mjs
```

桌面版冒烟测试：

```powershell
release\win-unpacked\"GILDED GRAVE.exe" --remote-debugging-port=9338
node .tmp\electron-qa.mjs 9338 electron-packaged-qa
```

`interaction-qa.mjs` 与 `release-qa.mjs` 使用本机 Chrome、CDP 和 4173 端口；它们是开发验证工具，不属于玩家发行内容。

## 素材与授权

- 游戏代码、角色、界面、程序化像素美术、音乐与音效均为本项目原创或由运行时代码生成。
- 字体使用 Fusion Pixel Font，遵循 SIL Open Font License 1.1。授权文件位于 `assets/fonts/fusion/OFL.txt` 与 `assets/fonts/fusion/LICENSES/`，并会随桌面版一起分发。
- 《Slotbound》仅作为玩法类型参考。本作的世界观、角色、文案、美术与音频均为独立创作。

## Steam 发布状态

v1.0.0 是可完整游玩的成品版本，并已准备 Steam 商店页文案、胶囊图、库页素材、图标与 1920×1080 截图。正式上架仍需外部账号与人工流程：Steamworks App ID、depot 配置、SteamPipe 上传、商店页审核、Steam SDK/成就/云存档接入、地区与定价设置、成品代码签名，以及可选的 Steam Deck 验证。详细清单见 `store/STEAM_CHECKLIST.md`。
