# 更新日志

## v1.4.4

- 新增插件图标（`assets/icon.png` 及矢量源文件 `assets/icon.svg`），并在 `orca-plugin.json` 中配置 `icon` 字段

## v1.4.3

- 在 `orca-plugin.json` 中补充 SPDX 许可证标识（`LicenseRef-All-Rights-Reserved`），以适配 Orca 社区插件目录自动校验

## v1.4.2

- 修复右键「移动到分组」时鼠标慢速滑过主菜单边框或斜向擦过相邻菜单项导致右侧分组列表自动消失的问题，并优化子菜单贴边对齐与左右弹出安全走廊

## v1.4.1

- 新增插件市场封面图（`assets/cover.jpg`），在 `orca-plugin.json` 中配置 `cover` 元数据

## v1.4.0

- 新增 macOS（Apple Silicon / Intel）平台支持，与 Windows 共用同一套插件与数据格式
- 适配 macOS 进程查找（两段式 `/bin/ps` 避免路径含空格或截断，过滤 Helper、daemon 与孤儿进程）及 `SIGUSR1` 调试端口唤起
- 优化跨平台交互：macOS 新增 `Option+↑` / `Option+↓` 切换 Bot（兼容 `Ctrl+↑` / `Ctrl+↓`），按下修饰键时不误触发拖拽，无主窗口时打开管理弹窗给出明确提示
- 新增 Windows 与 macOS 双端 GitHub Actions 自动单元测试与 Electron 端到端测试

## v1.3.0

- 重新设计分组管理界面：左侧选分组，右侧管理 Bot，支持搜索、勾选多个一起移动、拖到左侧分组和直接改名
- 管理界面显示 Bot 头像与来源，便于区分同名 Bot
- 状态栏不再常驻「分组」按钮，只在加载失败时提示并可点击重试
- 修复有未读内容的 Bot 名称前多出「未读：」的问题

## v1.2.0

- Bot 右键菜单新增「移动到分组」，可选择已有分组或新建分组并移入，支持多选
- 修复启用分组后 Bots 列表出现粗滚动条的问题

## v1.1.0

首个正式发布版本。

- 在 Windows 版 Orca 左侧的 Bots 列表中加入可折叠分组，显示 Bot 数量与待处理提醒
- 支持右键菜单、拖拽换组、管理弹窗，以及 `Ctrl+↑` / `Ctrl+↓` 按分组顺序切换 Bot
- 支持一键停用并还原侧边栏
