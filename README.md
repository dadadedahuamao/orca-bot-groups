<div align="center">
  <img src="assets/icon.svg" width="72" height="72" alt="Orca Bot Groups Logo" />
  <h1>Bot 分组</h1>
  <p><strong>面向 Windows 与 macOS 版 Orca 的侧边栏 Bot 分组插件</strong></p>
  <p>可折叠分组与未读橙点提醒、侧边栏拖拽精确定位、右键安全走廊二级菜单、双栏集中管理弹窗、多选批量移动与跨分组实时搜索</p>
  <p>
    <a href="https://github.com/dadadedahuamao/orca-bot-groups"><img src="https://img.shields.io/badge/Version-v1.4.4-2563eb" height="20" alt="Version v1.4.4" /></a>
    <img src="https://img.shields.io/badge/Orca-%3E%3D1.4.310-0f172a" height="20" alt="Orca >= 1.4.310" />
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS-475569" height="20" alt="Platform Windows | macOS" />
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-All%20Rights%20Reserved-d97706" height="20" alt="License All Rights Reserved" /></a>
  </p>
  <p>
    <a href="#界面预览">界面预览</a> |
    <a href="#核心特性">核心特性</a> |
    <a href="#使用指南">使用指南</a> |
    <a href="#安装升级与卸载">安装与卸载</a> |
    <a href="#快捷键命令与数据说明">快捷键与数据</a> |
    <a href="#工作原理与安全边界">工作原理与风险</a> |
    <a href="#开发与测试">开发与测试</a> |
    <a href="#更新日志">更新日志</a>
  </p>
</div>

<p align="center">
  <img src="docs/screens/00-overview.png" alt="Orca Bot Groups 侧边栏分组总览" width="100%" />
</p>

> 非官方 Orca 桌面端插件：按研发、创作、研究、办公等工作场景为左侧 Bots 列表建立可折叠、可拖拽的分组结构。常用分组保持展开，其余一键收起；收起后组内出现未读消息或待处理事项时仍以橙点醒目提示。所有分组配置仅保存在本机，并自动同步备份至插件私有存储。

---

## 界面预览

<table>
  <tr>
    <th width="50%">侧边栏折叠、未读提醒与快捷菜单</th>
    <th width="50%">Bot 右键菜单与梯形安全走廊</th>
  </tr>
  <tr>
    <td>
      <img src="docs/screens/01-groups.png" alt="侧边栏分组折叠、未读提醒与分组操作菜单" width="100%" />
      <p>点击分组标题即可折叠或展开，标题旁实时展示组内 Bot 数量；折叠后的分组内若有未读消息或待处理 Bot，标题右侧会自动亮起橙色圆点。右键标题或点击 <code>⋯</code> 可重命名、新建、上下排序、全部折叠/展开、进入集中管理或删除分组。</p>
    </td>
    <td>
      <img src="docs/screens/02-move.png" alt="右键 Bot 通过移动到分组二级菜单快速归组" width="100%" />
      <p>右键单个 Bot（或先在 Orca 中多选多个 Bot 再右键），在「移动到分组」二级菜单中勾选目标分组，或点击「新建分组并移入…」一步完成建组与归类。内置梯形安全走廊与防误关宽限，斜向滑过相邻菜单项或缓慢越过边框时子菜单稳定不闪退，靠边时自动向左展开。</p>
    </td>
  </tr>
  <tr>
    <th>双栏集中管理与多选批量移动</th>
    <th>跨分组实时搜索与单行快速改组</th>
  </tr>
  <tr>
    <td>
      <img src="docs/screens/03-batch.png" alt="管理分组双栏弹窗与底部多选批量移动工具条" width="100%" />
      <p>左侧按「全部 Bot / 自定义分组 / 未分组」切换，右侧清晰展示每个 Bot 的头像与来源（本机、群聊、其他设备及离线状态），同名 Bot 也能一目了然。勾选多个 Bot 后通过底部悬浮条一键批量移动，或直接把单条/多条已选 Bot 拖到左侧分组。</p>
    </td>
    <td>
      <img src="docs/screens/04-search.png" alt="管理分组弹窗跨分组实时搜索与快速切换所属分组" width="100%" />
      <p>在顶部搜索框输入关键字即可跨全部分组即时筛选 Bot，列表右侧直观标出当前所属分组，点击分组胶囊可直接换组或新建分组并移入。切换到普通分组时，点击顶部标题即可原地改名，无需额外弹窗。</p>
    </td>
  </tr>
</table>

---

## 核心特性

- **原生融入侧边栏，无损兼容宿主**：仅通过 CSS `order` 与非侵入式标记排布分组顺序，不移动也不删除 Orca 原生 DOM 节点；自动继承 Orca 浅色/深色主题变量与原生细滚动条，在 Orca 侧边栏使用搜索时自动让位，清空搜索后无缝恢复分组。
- **收起不漏动态提醒**：每个分组标题显示实时 Bot 计数；当分组处于折叠状态且组内存在未读消息或等待处理的 Bot 时，自动在标题旁亮起橙色提醒圆点。
- **多种移动方式，单条与批量兼顾**：
  - **侧边栏直接拖拽**：将 Bot 拖到分组标题上即可追加到该组末尾，拖到两个 Bot 之间可按蓝色插入线精确排序，贴近列表上下边缘时自动平滑滚动。
  - **右键快捷归组**：直接在 Bot 原生右键菜单中注入「移动到分组」，支持单选与多选批量移动，并支持原地「新建分组并移入…」。
  - **双栏集中管理**：支持搜索、复选框多选批量移动、跨栏拖拽到左侧分组、顶部标题直接改名及分组上下排序。
- **顺滑防误关的子菜单体验**：右键「移动到分组」采用梯形安全走廊几何算法与双模式延迟收起机制，避免鼠标慢速滑过菜单边框或斜向擦过相邻菜单项时右侧分组列表意外消失；右侧空间不足时自动向左弹出。
- **头像与来源清晰辨识**：集中管理界面同步复制侧边栏 Bot 头像，并自动标注来源（`本机`、`群聊`、`其他设备`、`其他设备 · 已断开连接`），方便区分同名 Bot 与跨设备会话。
- **跨平台支持与静默状态栏**：Windows 与 macOS（Apple Silicon / Intel）共用同一套插件与数据格式；提供跳过折叠分组的键盘快速切换；状态栏平时完全隐藏，仅在加载失败时显示「分组异常」，悬浮可查看具体原因，点击一键重试。

---

## 使用指南

| 场景 | 操作方式 |
| --- | --- |
| **折叠或展开分组** | 点击分组标题，或聚焦标题后按 `Enter` / `Space`；分组菜单支持「全部折叠 / 全部展开」 |
| **新建、改名、排序、删除分组** | 右键分组标题，或点击标题右侧的 `⋯` 按钮（删除分组不会删除 Bot，组内 Bot 会安全回到「未分组」） |
| **单个 Bot 移到分组** | 右键 Bot →「移动到分组」，或直接将 Bot 拖到目标分组标题上 / 组内两个 Bot 之间 |
| **一次移动多个 Bot** | 先在 Orca 侧边栏多选 Bot，再右键其中一个 →「移动到分组」；或在管理弹窗中勾选后点击底部「移动到」 |
| **集中管理与批量拖拽** | 分组标题 `⋯` →「管理分组…」，或命令面板运行 `Bot 分组：管理分组`；弹窗内可把单条或多条已选 Bot 直接拖到左侧分组 |
| **跨分组搜索 Bot** | 打开「管理分组」弹窗，在顶部搜索框输入关键字，即可跨全部自定义分组与「未分组」即时检索并修改归属 |
| **按分组顺序切换 Bot** | 焦点不在输入框/终端/编辑器时，Windows 按 `Ctrl+↑` / `Ctrl+↓`，macOS 按 `Option+↑` / `Option+↓`（亦兼容 `Ctrl+↑` / `Ctrl+↓`），自动跳过已折叠分组 |
| **异常排查与重试** | 若状态栏出现「分组异常」，将指针悬停其上查看原因，排查后点击该状态栏项或运行 `Bot 分组：重新加载` |

---

## 安装、升级与卸载

> **环境要求**：需要 **Orca 1.4.310 或更高版本**，支持 **Windows** 与 **macOS**（Apple Silicon / Intel）。本插件无需克隆源码或安装额外依赖，直接通过 `orca plugin` 命令即可安装。

### 方式一：命令行一键安装（推荐）

在终端中执行：

```sh
orca plugin install dadadedahuamao/orca-bot-groups
```

首次安装时，Orca 会展示插件声明的权限并给出带 `--approve` 的确认命令；核对无误后执行该命令即可完成安装。安装后每次启动 Orca 会自动加载分组（启动瞬间状态栏可能短暂闪现，因为 Orca 依赖状态栏声明自动拉起插件）。

- Windows 若终端提示找不到 `orca`，可使用完整路径：`%LOCALAPPDATA%\Programs\orca\resources\bin\orca.cmd`。

### 方式二：交给 Agent 自动安装

你也可以将下面这段提示发送给 Orca 中的 Agent 或其他具备终端能力的助手：

> 请帮我安装 Orca Bot 分组插件：`orca plugin install dadadedahuamao/orca-bot-groups`。请不要跳过权限确认步骤——把 Orca 输出的权限清单和带 `--approve` 的确认命令完整展示给我，由我确认后再完成最终安装。

### 升级、停用与卸载

- **升级至最新版**：
  ```sh
  orca plugin update dadadedahuamao.bot-groups-win
  ```
- **安全停用并还原侧边栏**：先在 Orca 命令面板运行 **`Bot 分组：停用并还原侧边栏`**，再禁用或卸载插件（若直接禁用，重启 Orca 后侧边栏也会自动恢复原样）。
- **卸载插件**：
  ```sh
  orca plugin uninstall dadadedahuamao.bot-groups-win
  ```

<details>
<summary><strong>从本地源码安装或开发模式加载（开发者可选）</strong></summary>

如需基于本地仓库调试或体验未发布修改：

```sh
git clone https://github.com/dadadedahuamao/orca-bot-groups.git
cd orca-bot-groups
orca plugin install .
```

或使用开发模式直接加载工作区：

```sh
orca plugin dev load .
```

</details>

---

## 快捷键、命令与数据说明

<details>
<summary><strong>展开查看全部命令、快捷键、权限清单与本地存储机制</strong></summary>

### 命令面板命令

| 命令标题 | 命令 ID | 说明 |
| --- | --- | --- |
| **Bot 分组：管理分组** | `manage` | 打开双栏「管理分组」弹窗（若尚未注入则自动先加载分组） |
| **Bot 分组：重新加载** | `reload` | 重新注入分组界面并同步备份配置（端口冲突解决或窗口重建后可用） |
| **Bot 分组：停用并还原侧边栏** | `restore` | 先备份当前配置，再移除所有注入样式与标题节点，立即恢复 Orca 原生侧边栏 |

### 快捷键一览

| 快捷键 | 作用域 | 说明 |
| --- | --- | --- |
| `Ctrl+↑` / `Ctrl+↓` | Orca 主窗口（非输入态） | 按当前分组顺序切换上一个 / 下一个可见 Bot，自动跳过折叠分组 |
| `Option+↑` / `Option+↓` | macOS 主窗口（非输入态） | macOS 原生顺手组合键，效果同上（同时兼容 `Ctrl+↑` / `Ctrl+↓`） |
| `Enter` / `Space` | 聚焦在分组标题时 | 切换当前分组的展开 / 折叠状态 |
| `↑` / `↓` | 分组操作菜单 / 移动子菜单内 | 在可用菜单项之间循环移动焦点 |
| `Tab` / `Shift+Tab` | 「管理分组」弹窗内 | 在弹窗内部控件之间循环切换焦点，防止焦点逃逸到背景 |
| `Esc` | 侧边栏与弹窗 | 按层级依次关闭：取消拖拽 → 关闭右键子菜单 → 关闭菜单 → 放弃标题改名 → 关闭管理弹窗 |

### 权限声明（`orca-plugin.json`）

| 字段 / 权限 | 值 | 用途 |
| --- | --- | --- |
| `execution` | `trusted-worker` | 以受信任工作进程运行，用于向本机 Orca 主进程注入侧边栏分组脚本 |
| `storage:own` | 私有存储 | 在插件私有存储中持久化备份分组配置，防止页面缓存丢失 |

### 本地数据存储与容灾保护

- **双层本地存储**：所有分组配置仅存本机，不上传任何云端服务。主配置实时保存在窗口 `localStorage`（键名 `orcaBotGroupsWin.v1`）；每次加载、重新加载、停用还原以及从命令面板打开管理弹窗时，自动向插件 `storage:own`（键名 `config`）写入一份备份。
- **损坏修复与数据保留**：读取配置时自动执行结构校验与去重（`normalize`），若页面存储缺失或损坏则自动从插件备份恢复；分组名自动规范化空白并限制最长 40 个字符。
- **离线与新增 Bot 处理**：暂时离线或当前未出现在侧边栏的 Bot 会完整保留其原有分组归属，下次出现时自动归位；新创建的 Bot 自动进入「未分组」末尾。

</details>

---

## 工作原理与安全边界

Orca 官方插件 API 暂未开放左侧 Bots 列表 DOM 的直接扩展点。为了实现无感、流畅的侧边栏分组体验，本插件采用以下机制：

1. **精准定位主进程**：沿父进程链查找当前运行的 Orca 主进程（Windows 通过 `Win32_Process`，macOS 通过两段式 `/bin/ps` 排除 Helper、daemon 与孤儿进程）。
2. **短暂开启并即刻关闭调试端口**：仅在加载、重新加载、停用还原或从命令面板打开管理弹窗时，短暂唤起 Orca 主进程自带的本机调试端口（`127.0.0.1:9229`，Windows 调用 `process._debugProcess`，macOS 发送 `SIGUSR1`，全程约 1 秒），先核对目标 PID 确保端口属于当前 Orca 进程，再向主窗口注入渲染脚本并立即关闭端口。
3. **只读保护与自动补装**：窗口重载或新建主窗口时由主进程监听 `did-finish-load` 自动补装分组界面；若未来 Orca 界面结构升级导致无法识别 Bots 列表，插件不做任何破坏性改动，侧边栏保持 Orca 原样。

### 使用前请知悉

- **短暂调试端口窗口**：调试端口开启的约 1 秒内，本机其他程序理论上也可连接 `127.0.0.1:9229`；执行完毕后端口立即关闭。
- **端口冲突处理**：若 `9229` 端口正被其他 Node.js 调试进程占用，插件会校验 PID 并拒绝执行，同时在状态栏提示「分组异常」；释放端口后点击状态栏或执行「重新加载」即可。
- **原生拖拽能力变更**：启用分组后，Orca 原生的 Bot 拖拽排序与拖出独立窗口功能会被分组拖拽接管而暂不可用；按下修饰键（`Ctrl` / `Cmd` / `Shift` / `Alt`）点击时不会误触发拖拽。

---

## 开发与测试

本仓库无运行时第三方 npm 依赖，使用纯 ESM 编写，包含单元测试、Worker 集成测试与独立 Electron 端到端回归测试（不触碰本机正在运行的 Orca 实例）。

| 命令 | 说明 |
| --- | --- |
| `npm test` | 运行全部 12 项核心逻辑、进程查找、安全走廊与 Worker 测试（`test/*.test.mjs`） |
| `npm run test:electron` | 在独立 Electron + 模拟侧边栏页面中运行 22 项端到端交互与轨迹回归测试（需设置 `OBG_ELECTRON`） |
| `npm run validate` | 调用 `orca plugin validate . --json` 校验插件清单与元数据 |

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

<details>
<summary><strong>项目结构与主进程注入注意事项</strong></summary>

```text
orca-bot-groups/
├── main.mjs                 # 插件工作进程入口：命令注册、队列调度、状态栏与配置备份
├── orca-plugin.json         # Orca 插件清单（v2，含图标、封面、命令与权限声明）
├── src/
│   ├── model.js             # 分组数据纯逻辑、布局计算、键盘邻近查找与安全走廊几何算法
│   ├── renderer.js          # 注入主窗口的侧边栏分组、拖拽、右键二级菜单与管理弹窗
│   └── inject.mjs           # 跨平台主进程定位、调试端口会话与窗口自动补装脚本
├── test/
│   ├── model.test.mjs       # 模型、进程解析与安全走廊单元测试
│   ├── worker.test.mjs      # 插件 Worker 语法与异常兜底测试
│   └── electron/            # 独立 Electron 模拟宿主与端到端回归测试
├── assets/                  # 插件图标（icon.svg / icon.png）与市场封面（cover.jpg）
└── docs/screens/            # README 展示配图（1920 × 1200）
```

> **开发提醒**：修改 [src/inject.mjs](src/inject.mjs) 时务必注意——Orca 主进程遇到未捕获异常会直接退出，因此在主进程中注册的每个事件回调都必须自行 `try/catch` 捕获异常，且回调内部不可依赖 `require`。

</details>

---

## 更新日志

完整历史记录请参阅 [CHANGELOG.md](CHANGELOG.md)。

### v1.4.4
- 新增插件图标（`assets/icon.png` 及矢量源文件 `assets/icon.svg`），并在 `orca-plugin.json` 中配置 `icon` 字段。

### v1.4.3
- 在 `orca-plugin.json` 中补充 SPDX 许可证标识（`LicenseRef-All-Rights-Reserved`），适配 Orca 社区插件目录自动校验。

### v1.4.2
- 修复右键「移动到分组」时鼠标慢速滑过主菜单边框或斜向擦过相邻菜单项导致右侧分组列表自动消失的问题，并优化子菜单贴边对齐与左右弹出安全走廊。

### v1.4.1
- 新增插件市场封面图（`assets/cover.jpg`），并在 `orca-plugin.json` 中配置 `cover` 元数据。

### v1.4.0
- 新增 **macOS（Apple Silicon / Intel）** 平台支持，与 Windows 共用同一套插件与数据格式。
- 适配 macOS 两段式 `/bin/ps` 主进程查找（过滤 Helper、daemon 与孤儿进程）及 `SIGUSR1` 调试端口唤起。
- 优化跨平台交互：macOS 新增 `Option+↑` / `Option+↓` 切换 Bot（兼容 `Ctrl+↑` / `Ctrl+↓`），按下修饰键时不误触发拖拽，无主窗口时打开管理弹窗给出明确提示。
- 新增 Windows 与 macOS 双端 GitHub Actions 自动单元测试与 Electron 端到端测试。

### v1.3.0
- 重新设计双栏「管理分组」界面：左侧选分组，右侧管理 Bot，支持跨分组搜索、勾选多选批量移动、拖到左侧分组及直接改名。
- 管理界面显示 Bot 头像与来源，便于区分同名 Bot 与跨设备会话；状态栏改为平时隐藏，仅在加载失败时提示并可点击重试。
- 修复有未读内容的 Bot 名称前多出「未读：」的问题。

### v1.2.0
- Bot 右键菜单新增「移动到分组」，支持选择已有分组或新建分组并移入，支持多选。
- 修复启用分组后 Bots 列表出现粗滚动条的问题。

### v1.1.0
- 首个正式发布版本：在左侧 Bots 列表中加入可折叠分组、Bot 计数与未读橙点提醒，支持右键菜单、拖拽换组、管理弹窗、`Ctrl+↑` / `Ctrl+↓` 按组切换与一键停用还原侧边栏。

---

## 同系列插件

- **[Orca Bot Groups](https://github.com/dadadedahuamao/orca-bot-groups)**：面向 Windows 与 macOS 版 Orca 的侧边栏 Bot 分组插件（当前项目）
- **[Orca Tasks](https://github.com/dadadedahuamao/orca-tasks)**：面向 Orca 桌面端的跨项目任务看板
- **[Codex Tasks](https://github.com/dadadedahuamao/codex-tasks)**：面向 OpenAI Codex 桌面端的 MCP App 与本地 Web 任务看板
- **[Agy Tasks](https://github.com/dadadedahuamao/agy-tasks)**：面向 Antigravity 客户端与 `agy` 命令行的双端任务看板

---

## 许可协议与链接

- **许可协议**：本项目采用 **All Rights Reserved（保留所有权利 / 源码可见）** 协议，非开源软件，详见 [LICENSE](LICENSE)。
  - **允许**：个人非商业目的查看源码，以及按原样下载、安装和使用官方未修改版本。
  - **禁止**：未经作者事先书面授权，禁止任何形式的修改、二次开发、衍生作品制作、再分发及商业使用。
- **第三方声明**：注入流程参考了 MIT 协议的 [Azure12355/orca-bot-groups](https://github.com/Azure12355/orca-bot-groups)（macOS），详见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
- **问题反馈**：[GitHub Issues](https://github.com/dadadedahuamao/orca-bot-groups/issues)
