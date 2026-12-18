# Bot 分组

<p>
  <img src="https://img.shields.io/badge/Version-v1.4.1-2563eb" height="20" alt="Version v1.4.1" />
  <img src="https://img.shields.io/badge/Orca-%3E%3D1.4.310-0f172a" height="20" alt="Orca >= 1.4.310" />
  <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS-475569" height="20" alt="Platform Windows | macOS" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-All%20Rights%20Reserved-d97706" height="20" alt="License All Rights Reserved" /></a>
</p>

在 Orca 左侧的 Bots 列表中加入可折叠、可拖拽的分组。非官方插件，支持 Windows 与 macOS，需要 Orca 1.4.310 或更高版本。

## 安装

```sh
orca plugin install dadadedahuamao/orca-bot-groups
```

插件会运行代码，首次安装会列出所需权限并给出带 `--approve` 的命令，确认后再执行该命令。安装后每次启动 Orca 会自动加载。

## 使用

| 操作 | 方法 |
| --- | --- |
| 折叠或展开 | 点击分组标题 |
| 新建、重命名、排序、删除分组 | 右键分组标题，或点标题右侧的 `⋯` |
| 把 Bot 移到分组 | 右键 Bot →「移动到分组」，或拖到分组标题上、两个 Bot 之间 |
| 一次移动多个 Bot | 先在 Orca 中多选 Bot，再右键其中一个 →「移动到分组」 |
| 集中管理 | 分组标题的 `⋯` →「管理分组…」，或命令面板「Bot 分组：管理分组」。可搜索、勾选多个 Bot 一起移动，或拖到左侧分组 |
| 切换 Bot | 焦点不在输入框时，Windows 按 `Ctrl+↑` / `Ctrl+↓`，macOS 按 `Option+↑` / `Option+↓`（亦兼容 `Ctrl+↑` / `Ctrl+↓`），会跳过折叠的分组 |

折叠的分组内有未读或等待处理的 Bot 时，标题会显示橙色圆点。

状态栏平时不显示本插件，只在加载失败时出现「分组异常」，指针移上去可查看原因，点击重试。启动 Orca 时可能短暂闪现，因为 Orca 依靠状态栏条目自动启动插件。

## 停用与卸载

先在命令面板运行「Bot 分组：停用并还原侧边栏」，再禁用或卸载插件。直接禁用时，重启 Orca 后侧边栏恢复原样。

## 工作原理与风险

Orca 的插件接口不开放左侧 Bots 列表。插件会短暂打开 Orca 主进程的本机调试端口（127.0.0.1:9229，约 1 秒），注入界面脚本后立即关闭。加载、重新加载、停用和从命令面板打开管理弹窗时各执行一次或数次。

- 端口打开期间，本机其他程序也能连接它
- Orca 更新可能使插件失效。读不到列表时插件不做改动，界面保持 Orca 原样
- 9229 端口被其他程序（例如正在调试的 Node 项目）占用时无法加载，释放后运行「重新加载」
- 启用分组后，Orca 自带的 Bot 拖拽排序和拖出独立窗口不可用
- 分组只保存在本机，加载和从命令面板打开管理弹窗时会备份到插件存储

## 开发

```powershell
# Windows (PowerShell)
npm test
$env:OBG_ELECTRON = '<electron.exe 路径>'; npm run test:electron
```

```sh
# macOS
npm test
OBG_ELECTRON='<Electron 可执行文件路径>' npm run test:electron
```

端到端测试使用独立的 Electron 和模拟页面，不接触正在运行的 Orca。修改 `src/inject.mjs` 时注意：Orca 主进程遇到未捕获异常会退出，主进程中的回调必须自行处理异常，且不能在回调里使用 `require`。

## 同系列插件

- **[Orca Bot Groups](https://github.com/dadadedahuamao/orca-bot-groups)**：面向 Windows 与 macOS 版 Orca 的侧边栏 Bot 分组插件（当前项目）
- **[Orca Tasks](https://github.com/dadadedahuamao/orca-tasks)**：面向 Orca 桌面端的跨项目任务看板
- **[Codex Tasks](https://github.com/dadadedahuamao/codex-tasks)**：面向 OpenAI Codex 桌面端的 MCP App 与本地 Web 任务看板
- **[Agy Tasks](https://github.com/dadadedahuamao/agy-tasks)**：面向 Antigravity 客户端与 `agy` 命令行的双端任务看板

## 许可协议与链接

- **许可协议**：本项目采用 **All Rights Reserved（保留所有权利 / 源码可见）** 协议，非开源软件，详见 [LICENSE](LICENSE)。
  - **允许**：个人非商业目的查看源码，以及按原样下载、安装和使用官方未修改版本。
  - **禁止**：未经作者事先书面授权，禁止任何形式的修改、二次开发、衍生作品制作、再分发及商业使用。
- **第三方声明**：注入流程参考了 MIT 协议的 [Azure12355/orca-bot-groups](https://github.com/Azure12355/orca-bot-groups)（macOS），详见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
- **问题反馈**：[GitHub Issues](https://github.com/dadadedahuamao/orca-bot-groups/issues)
