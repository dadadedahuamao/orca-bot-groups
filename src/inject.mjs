// 把分组界面送进 Orca 窗口
//
// 插件接口不开放左侧 Bots 列表，因此短暂借用 Orca 主进程自带的 Node 调试端口：
// 打开端口、执行一段脚本、立即关闭。Orca 主进程遇到未捕获异常会退出，
// 所以在主进程里执行的每个回调都必须自己处理异常，且不能在回调里使用 require
import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'

const run = promisify(execFile)
const PORT = 9229
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** 合并模型与渲染脚本，去掉模块语法后包成可直接执行的一段代码 */
export async function rendererSource(options) {
  const read = (name) => readFile(new URL(name, import.meta.url), 'utf8')
  const [model, renderer] = await Promise.all([read('./model.js'), read('./renderer.js')])
  const plain = (s) => s.replace(/^import .*$/gm, '').replace(/^export /gm, '')
  return `(() => {\n${plain(model)}\n${plain(renderer)}\nreturn startBotGroups(${JSON.stringify(options)})\n})()`
}

/**
 * 生成在主进程执行的表达式
 * source 非空时安装脚本并在窗口重载后自动补装，call 为随后在主窗口执行的页面代码，
 * remove 为真时移除已安装的脚本
 */
export function mainExpression({ source = null, call = null, remove = false }) {
  return `(async () => {
  const electron = require('electron')
  const inspector = require('inspector')
  const closeSoon = () => setTimeout(() => { try { inspector.close() } catch {} }, 300)
  try {
    if (process.type !== 'browser') return { error: 'not-main-process' }
    const { app, BrowserWindow } = electron
    const KEY = '__orcaBotGroupsWin'
    const isMain = (wc) => { try { return !wc.isDestroyed() && /\\/out\\/renderer\\/index\\.html/.test(wc.getURL()) } catch { return false } }
    const exec = async (wc, code) => { try { return isMain(wc) ? await wc.executeJavaScript(code, true) : null } catch (e) { return { error: String(e && e.message || e) } } }
    const source = ${JSON.stringify(source)}
    if (source || ${remove}) { try { globalThis[KEY]?.dispose() } catch {} delete globalThis[KEY] }
    const windows = () => BrowserWindow.getAllWindows().filter((w) => isMain(w.webContents))
    if (${remove}) for (const w of windows()) await exec(w.webContents, 'window.__orcaBotGroupsWin?.dispose()')
    const results = []
    if (source) {
      const watched = new Map()
      const watch = (wc) => {
        if (watched.has(wc)) return
        const onLoad = () => { exec(wc, source) }
        watched.set(wc, onLoad)
        wc.on('did-finish-load', onLoad)
        wc.once('destroyed', () => watched.delete(wc))
      }
      const onWindow = (_event, win) => { try { watch(win.webContents) } catch {} }
      app.on('browser-window-created', onWindow)
      globalThis[KEY] = { dispose() {
        app.removeListener('browser-window-created', onWindow)
        for (const [wc, fn] of watched) { try { if (!wc.isDestroyed()) wc.removeListener('did-finish-load', fn) } catch {} }
        watched.clear()
      } }
      for (const w of BrowserWindow.getAllWindows()) {
        watch(w.webContents)
        if (!w.webContents.isLoading() && isMain(w.webContents)) results.push(await exec(w.webContents, source))
      }
    }
    let value = null
    const call = ${JSON.stringify(call)}
    if (call) {
      const w = windows().find((x) => x.isFocused()) || windows()[0]
      value = w ? await exec(w.webContents, call) : { error: 'no-window' }
    }
    return { results, value }
  } catch (e) {
    return { error: String(e && e.message || e) }
  } finally {
    closeSoon()
  }
})()`
}

const CHILD_ARG = /--type=|--orca-internal-child|(?:plugin-host|daemon|daemon-relay|utility-worker-host)-entry\.js\b/i

/** 取出可执行路径末尾的文件名，兼容 Windows 与 macOS 路径 */
const baseName = (name) => String(name ?? '').replace(/^.*[/\\]/, '')

/** 解析 macOS 的 ps 输出，可选合并按进程号查询到的完整命令行 */
export function parsePs(listOutput, commandOutput = '') {
  const commands = new Map()
  for (const line of String(commandOutput).split(/\r?\n/)) {
    const m = /^\s*(\d+)\s+(.+?)\s*$/.exec(line)
    if (m) commands.set(Number(m[1]), m[2])
  }
  const processes = []
  for (const line of String(listOutput).split(/\r?\n/)) {
    const m = /^\s*(\d+)\s+(\d+)\s+(.+?)\s*$/.exec(line)
    if (!m) continue
    const pid = Number(m[1])
    processes.push({
      pid,
      ppid: Number(m[2]),
      name: baseName(m[3]),
      commandLine: commands.get(pid) ?? ''
    })
  }
  return processes
}

/** 从进程表中沿父进程链查找 Orca 主进程，排除子进程、内部入口与父进程同为 Orca 的进程 */
export function pickMainPid(processes, start) {
  const byId = new Map(processes.map((p) => [p.pid, p]))
  const isOrca = (p) => /^orca(?:\.exe)?$/i.test(baseName(p?.name))
  const visited = new Set()
  for (let p = byId.get(start); p && !visited.has(p.pid); p = byId.get(p.ppid)) {
    visited.add(p.pid)
    if (isOrca(p) && !isOrca(byId.get(p.ppid)) && !CHILD_ARG.test(p.commandLine ?? '')) return p.pid
  }
  return null
}

/** 读取 macOS 进程表，并仅补查祖先链上少数进程的完整命令行，避免路径含空格或输出截断 */
async function readDarwinProcesses(start) {
  const opts = { timeout: 20000, maxBuffer: 16 * 1024 * 1024 }
  const { stdout: listOut } = await run('/bin/ps', ['-axww', '-o', 'pid=,ppid=,comm='], opts)
  const base = parsePs(listOut)
  const byId = new Map(base.map((p) => [p.pid, p]))
  const chain = []
  const seen = new Set()
  for (let p = byId.get(start); p && !seen.has(p.pid); p = byId.get(p.ppid)) {
    seen.add(p.pid)
    chain.push(p.pid)
  }
  if (!chain.length) return base
  try {
    const { stdout: cmdOut } = await run('/bin/ps', ['-p', chain.join(','), '-ww', '-o', 'pid=,args='], opts)
    return parsePs(listOut, cmdOut)
  } catch {
    return []
  }
}

/** 读取当前系统进程表并定位 Orca 主进程，找不到时抛错 */
export async function findMainPid(start = process.ppid) {
  let processes
  if (process.platform === 'win32') {
    const script =
      '[Console]::OutputEncoding=[Text.Encoding]::UTF8; ConvertTo-Json -Compress @(Get-CimInstance Win32_Process | Select-Object @{n="pid";e={$_.ProcessId}},@{n="ppid";e={$_.ParentProcessId}},@{n="name";e={$_.Name}},@{n="commandLine";e={if($_.Name -eq "Orca.exe"){$_.CommandLine}else{""}}})'
    const { stdout } = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      windowsHide: true,
      timeout: 20000,
      maxBuffer: 16 * 1024 * 1024
    })
    processes = JSON.parse(stdout)
  } else if (process.platform === 'darwin') {
    processes = await readDarwinProcesses(start)
  } else {
    throw new Error('当前系统暂不支持定位 Orca 主进程')
  }
  const pid = pickMainPid(processes, start)
  if (!pid) throw new Error('未找到 Orca 主进程')
  return pid
}

/** 读取调试端口上的目标，端口未打开时返回空 */
async function readTarget() {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/json/list`, { signal: AbortSignal.timeout(500) })
    return (await res.json())[0] ?? null
  } catch {
    return null
  }
}

/** 在已打开的调试会话中执行一段表达式，拿到结果后断开 */
function evaluate(url, expression) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url)
    const timer = setTimeout(() => finish(reject, new Error('调试会话超时')), 10000)
    /** 结束会话并返回结果，只有第一次调用生效 */
    function finish(settle, value) {
      clearTimeout(timer)
      try {
        ws.close()
      } catch {}
      settle(value)
    }
    ws.onerror = () => finish(reject, new Error('无法连接调试会话'))
    ws.onclose = () => finish(reject, new Error('调试会话提前断开'))
    ws.onopen = () =>
      ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, includeCommandLineAPI: true, awaitPromise: true, returnByValue: true } }))
    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data)
      if (msg.id !== 1) return
      const failed = msg.error?.message ?? msg.result?.exceptionDetails?.exception?.description ?? msg.result?.exceptionDetails?.text
      if (failed) finish(reject, new Error(failed))
      else finish(resolve, msg.result.result.value)
    }
  })
}

/** 打开指定进程的调试端口并执行表达式；先核对进程号，端口属于其他程序时不执行并报错 */
export async function runInMain(pid, expression) {
  let target = await readTarget()
  if (!target) {
    if (process.platform === 'win32') process._debugProcess(pid)
    else process.kill(pid, 'SIGUSR1')
    for (let i = 0; i < 30 && !target; i++) {
      await sleep(100)
      target = await readTarget()
    }
  }
  if (!target) throw new Error('Orca 的调试端口没有打开')
  const value = await evaluate(target.webSocketDebuggerUrl, `process.pid === ${pid} ? (${expression}) : { error: '端口 ${PORT} 被其他程序占用' }`)
  if (value?.error) throw new Error(value.error)
  // 等主进程关闭端口，保证紧接着的下一次调用重新打开
  for (let i = 0; i < 20 && (await readTarget()); i++) await sleep(100)
  return value
}
