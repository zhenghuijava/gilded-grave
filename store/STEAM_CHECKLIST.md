# GILDED GRAVE · Steam 发布清单

## 已完成

- [x] v1.0.0 完整可玩版本，12 波胜利/失败闭环。
- [x] Windows x64 免安装产物与压缩包。
- [x] Electron 单窗口桌面封装、单实例锁、外链拦截、全屏快捷键。
- [x] 商店页短描述、长描述、BBCode 版本、标签与操作说明。
- [x] 主胶囊、页头胶囊、小型胶囊、竖向胶囊、库页胶囊、英雄图、Logo、背景图与应用图标。
- [x] 7 张 1920×1080 实机截图。
- [x] 简体中文 UI、设置、暂停、帮助、图鉴、传承、成就与自动存档。
- [x] 字体 OFL 授权文件随发行包分发。
- [x] 首屏、响应式布局、存档恢复、暂停导航、放弃契约与完整 12 波自动回归。

## 发布方外部流程

以下项目需要 Steamworks 账号、App ID、证书或发行方决策，无法仅靠本项目文件完成：

- [ ] 创建 Steam Direct 应用并取得 App ID / Depot ID。
- [ ] 配置 Steamworks 商店页、发行日期、年龄分级、语言与地区定价。
- [ ] 准备并上传正式预告片（素材可复用 `store/branding`）。
- [ ] 配置 SteamPipe `app_build.vdf` 与 depot 映射，上传 `release/win-unpacked`。
- [ ] 决定是否接入 Steam 成就、云存档与 Overlay；当前成就为本地实现。
- [ ] 在 Windows 与 Steam Deck 上执行最终兼容性验证。
- [ ] 准备 EULA、隐私政策、客服渠道与发行方署名。
- [ ] 购买代码签名证书并签署可执行文件，降低 SmartScreen 警告。
- [ ] 提交商店页与构建版本审核，完成发行前检查。

## 上传建议

- Steam 构建请直接上传 `release/win-unpacked/` 的内容，不要把外层 zip 再包一层 depot。
- 启动参数使用默认值；可执行文件为 `GILDED GRAVE.exe`。
- 不要上传 `.tmp/`、`node_modules/`、`store/` 或 QA 脚本。
- 确认上传内容包含 `LICENSES/Fusion-Pixel/` 与 `README.txt`。
- 当前默认窗口最小尺寸为 1180×700，游戏在 1280×720 与 1920×1080 均通过布局检查。

## 已知边界

- 当前只提供简体中文 UI；“EN · SOON” 在设置中是禁用占位。
- 无在线多人、云存档、排行榜或 Steam 成就同步。
- 桌面版未做代码签名，Windows 可能显示来源未知提示。
- 无正式预告片；商店页目前只有截图与静态宣传图。
