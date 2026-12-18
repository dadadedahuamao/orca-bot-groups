// 在独立的 Electron 中端到端验证注入与界面操作，不接触正在运行的 Orca
// 用法：设置 OBG_ELECTRON 为 Electron 可执行文件路径后运行 npm run test:electron
import { spawn } from 'node:child_process'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { mainExpression, rendererSource, runInMain } from '../../src/inject.mjs'

const exe = process.env.OBG_ELECTRON
if (!exe) throw new Error('请先设置 OBG_ELECTRON 为 Electron 可执行文件的路径')
const data = mkdtempSync(join(tmpdir(), 'obg-'))
const shots = fileURLToPath(new URL('../shots/', import.meta.url))
mkdirSync(shots, { recursive: true })
const child = spawn(exe, [fileURLToPath(new URL('./app', import.meta.url))], { env: { ...process.env, OBG_USER_DATA: data, ELECTRON_RUN_AS_NODE: undefined }, stdio: ['ignore', 'pipe', 'pipe'] })
let exit = null
child.on('exit', (code) => (exit = code))
child.stderr.on('data', (d) => /UNCAUGHT|UNHANDLED/.test(d) && console.error(String(d)))
const pid = await new Promise((resolve, reject) => {
  child.stdout.on('data', (d) => { const m = /READY (\d+)/.exec(d); if (m) resolve(Number(m[1])) })
  setTimeout(() => reject(new Error('测试窗口没有启动')), 20000).unref()
})
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** 等页面完成待处理的一帧刷新后执行代码并返回结果，隐藏窗口的刷新可能较慢 */
const page = async (code) => {
  const { value } = await runInMain(pid, mainExpression({ call: `new Promise((r) => requestAnimationFrame(() => setTimeout(r, 20))).then(() => (${code}))` }))
  assert.ok(!value?.error, value?.error)
  return value
}
/** 以真实输入事件操作窗口，之后执行检查代码 */
const input = (events, after = 'null') => runInMain(pid, `(async () => { const { BrowserWindow } = require('electron'); const insp = require('inspector'); const w = BrowserWindow.getAllWindows()[0].webContents; BrowserWindow.getAllWindows()[0].focusOnWebView(); for (const e of ${JSON.stringify(events)}) { w.sendInputEvent(e); await new Promise(r => setTimeout(r, 60)) } const out = await w.executeJavaScript(${JSON.stringify(`new Promise(r => setTimeout(() => r(${after}), 120))`)}); setTimeout(() => { try { insp.close() } catch {} }, 300); return out })()`)
/** 保存截图 */
const shot = async (name) => writeFileSync(join(shots, name), Buffer.from(await runInMain(pid, `(async () => { const insp = require('inspector'); const i = await require('electron').BrowserWindow.getAllWindows()[0].webContents.capturePage(); setTimeout(() => { try { insp.close() } catch {} }, 300); return i.toPNG().toString('base64') })()`), 'base64'))
const ORDER = `[...document.querySelector('[data-obg-rows]').children].filter(n => getComputedStyle(n).visibility !== 'hidden').sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).map(n => n.classList.contains('obg-head') ? '#' + n.querySelector('.obg-name')?.textContent : n.querySelector('[data-worktree-title-inline-rename]').lastChild.textContent)`
const center = (sel) => page(`(() => { const r = ${sel}.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), top: Math.round(r.top), bottom: Math.round(r.bottom) } })()`)
const row = (i) => `document.querySelector('[data-bot-sidebar-entry="local/${i}"] [data-worktree-card-surface]')`
const drag = (a, b) => [{ type: 'mouseMove', x: a.x, y: a.y }, { type: 'mouseDown', button: 'left', clickCount: 1, x: a.x, y: a.y }, { type: 'mouseMove', button: 'left', modifiers: ['leftButtonDown'], x: a.x, y: a.y + 8 }, { type: 'mouseMove', button: 'left', modifiers: ['leftButtonDown'], x: b.x, y: b.y }, { type: 'mouseUp', button: 'left', clickCount: 1, x: b.x, y: b.y }]
const key = (keyCode, modifiers = []) => [{ type: 'keyDown', keyCode, modifiers }, { type: 'keyUp', keyCode, modifiers }]
let passed = 0
/** 执行一项检查并确认测试进程仍然存活 */
const check = async (name, fn) => { await fn(); assert.equal(exit, null, '宿主进程退出'); passed++; console.log(`通过 ${name}`) }

try {
  await check('首次注入后显示未分组', async () => {
    const { results } = await runInMain(pid, mainExpression({ source: await rendererSource({ backup: null }) }))
    assert.deepEqual(results, [{ active: true }])
    assert.deepEqual(await page(ORDER), ['#未分组', '小助手', '选题', '写稿', '排版', '产品经理', '测试'])
  })
  await check('菜单新建分组并命名', async () => {
    const h = await center(`document.querySelector('[data-obg-group="ungrouped"]')`)
    const right = [{ type: 'mouseDown', button: 'right', clickCount: 1, x: h.x, y: h.y }, { type: 'mouseUp', button: 'right', clickCount: 1, x: h.x, y: h.y }]
    assert.equal(await input(right, `document.querySelectorAll('.obg-menu').length`), 1)
    await page(`[...document.querySelectorAll('.obg-menu button')].find(b => b.textContent === '新建分组').click()`)
    assert.equal(await page(`document.activeElement.className`), 'obg-input')
    await page(`(() => { const i = document.activeElement; i.value = '内容域'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })()`)
    assert.equal((await page(ORDER))[0], '#内容域')
  })
  await check('拖到标题和行之间，不误开 Bot，也不触发 Orca 排序', async () => {
    await input(drag(await center(row(1)), await center(`document.querySelector('.obg-head:not([data-obg-group="ungrouped"])')`)))
    const a = await center(row(1))
    await input(drag(await center(row(2)), { x: a.x, y: a.top + 4 }))
    assert.deepEqual((await page(ORDER)).slice(0, 4), ['#内容域', '写稿', '选题', '#未分组'])
    assert.deepEqual(await page(`({ opened: state.opened, moves: state.orcaMoves })`), { opened: [], moves: 0 })
  })
  await shot('expanded.png')
  await check('普通点击仍能打开 Bot', async () => {
    const p = await center(row(3))
    assert.deepEqual(await input([{ type: 'mouseDown', button: 'left', clickCount: 1, x: p.x, y: p.y }, { type: 'mouseUp', button: 'left', clickCount: 1, x: p.x, y: p.y }], 'state.opened'), ['local/3'])
  })
  await check('按住修饰键点按并微移不触发分组拖拽', async () => {
    const before = await page(ORDER)
    const a = await center(row(3))
    const b = await center(`document.querySelector('.obg-head:not([data-obg-group="ungrouped"])')`)
    await input([
      { type: 'mouseMove', x: a.x, y: a.y },
      { type: 'mouseDown', button: 'left', clickCount: 1, modifiers: ['shift'], x: a.x, y: a.y },
      { type: 'mouseMove', button: 'left', modifiers: ['leftButtonDown', 'shift'], x: a.x, y: a.y + 8 },
      { type: 'mouseMove', button: 'left', modifiers: ['leftButtonDown', 'shift'], x: b.x, y: b.y },
      { type: 'mouseUp', button: 'left', clickCount: 1, modifiers: ['shift'], x: b.x, y: b.y }
    ])
    assert.deepEqual(await page(ORDER), before)
    assert.equal(await page(`document.querySelectorAll('.obg-dragging, .obg-line, .obg-drop').length`), 0)
  })
  await check('折叠后隐藏 Bot、显示提醒圆点，快捷键跳过折叠分组', async () => {
    await page(`document.querySelector('.obg-head:not([data-obg-group="ungrouped"])').click()`)
    assert.deepEqual((await page(ORDER)).slice(0, 3), ['#内容域', '#未分组', '小助手'])
    assert.equal(await page(`document.querySelector('.obg-head:not([data-obg-group="ungrouped"]) .obg-dot').hidden`), false)
    const mod = process.platform === 'darwin' ? 'alt' : 'control'
    assert.equal(await input(key('Down', [mod]), 'state.active'), 'local/4')
    await input([...key('Up', [mod]), ...key('Up', ['control'])])
    assert.equal(await page('state.active'), 'local/0')
  })
  await shot('collapsed.png')
  const MENU = `({ host: document.querySelectorAll('[data-slot="context-menu-content"][data-state="open"]').length, sub: document.querySelectorAll('.obg-sub').length })`
  const rect = (sel) => page(`(() => { const r = ${sel}.getBoundingClientRect(); return { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } })()`)
  const rightClick = async (sel) => { const p = await center(sel); await input([{ type: 'mouseDown', button: 'right', clickCount: 1, x: p.x, y: p.y }, { type: 'mouseUp', button: 'right', clickCount: 1, x: p.x, y: p.y }]) }
  const hover = async (sel) => { const p = await center(sel); await input([{ type: 'mouseMove', x: p.x - 3, y: p.y }, { type: 'mouseMove', x: p.x, y: p.y }]) }
  const press = async (sel) => { const p = await center(sel); await input([{ type: 'mouseMove', x: p.x, y: p.y }, { type: 'mouseDown', button: 'left', clickCount: 1, x: p.x, y: p.y }, { type: 'mouseUp', button: 'left', clickCount: 1, x: p.x, y: p.y }]); await sleep(400) }
  const pick = (text) => `[...document.querySelectorAll('.obg-sub button')].find(b => b.textContent.startsWith('${text}'))`
  await check('右键把 Bot 移到已有分组（慢速滑过主菜单边框与缝隙不消失）', async () => {
    await rightClick(row(5))
    await hover(`document.querySelector('.obg-move')`)
    assert.deepEqual(await page(MENU), { host: 1, sub: 1 })
    assert.equal(await page(`${pick('未分组')}.disabled`), true)
    await shot('move-menu.png')
    const hostRect = await rect(`document.querySelector('[data-slot="context-menu-content"][data-state="open"]')`)
    const moveRect = await rect(`document.querySelector('.obg-move')`)
    const destRect = await rect(pick('内容域'))
    // 依次经过菜单项右缘、主菜单右侧 padding/border、主子菜单缝隙，再落到子菜单选项上点击
    await input([
      { type: 'mouseMove', x: moveRect.right - 2, y: moveRect.y },
      { type: 'mouseMove', x: hostRect.right - 2, y: moveRect.y },
      { type: 'mouseMove', x: hostRect.right + 1, y: moveRect.y },
      { type: 'mouseMove', x: destRect.x, y: destRect.y }
    ])
    assert.deepEqual(await page(MENU), { host: 1, sub: 1 })
    await press(pick('内容域'))
    assert.deepEqual(await page(MENU), { host: 0, sub: 0 })
    assert.equal(await page(`document.querySelector('.obg-count').textContent`), '3')
  })
  await check('斜向擦过相邻菜单项不误关，垂直切换与停留在相邻项时正常收起', async () => {
    await rightClick(row(4))
    await hover(`document.querySelector('.obg-move')`)
    const moveRect = await rect(`document.querySelector('.obg-move')`)
    const delRect = await rect(`[...document.querySelectorAll('[data-slot="context-menu-content"] [role="menuitem"]')].find(n => n.textContent.includes('删除'))`)
    const renameRect = await rect(`[...document.querySelectorAll('[data-slot="context-menu-content"] [role="menuitem"]')].find(n => n.textContent.includes('重命名'))`)
    const bottomDest = await rect(pick('新建分组'))
    // 从「移动到分组」斜向右下方擦过「删除 bot」进入子菜单底部选项，子菜单应保持打开
    await input([
      { type: 'mouseMove', x: moveRect.x, y: moveRect.y },
      { type: 'mouseMove', x: Math.round((moveRect.x + delRect.right) / 2), y: delRect.y },
      { type: 'mouseMove', x: bottomDest.x, y: bottomDest.y }
    ])
    assert.deepEqual(await page(MENU), { host: 1, sub: 1 })
    // 从子菜单主动切回主菜单「重命名」后迅速收起
    await input([
      { type: 'mouseMove', x: renameRect.x, y: renameRect.y },
      { type: 'mouseMove', x: renameRect.x + 2, y: renameRect.y }
    ])
    assert.deepEqual(await page(MENU), { host: 1, sub: 0 })
    // 重新展开后垂直移到「重命名」并在其上微移，应迅速收起
    await hover(`document.querySelector('.obg-move')`)
    assert.deepEqual(await page(MENU), { host: 1, sub: 1 })
    await input([
      { type: 'mouseMove', x: renameRect.x, y: renameRect.y },
      { type: 'mouseMove', x: renameRect.x - 2, y: renameRect.y }
    ])
    assert.deepEqual(await page(MENU), { host: 1, sub: 0 })
    // 斜移到「删除 bot」安全走廊内后停住不动，超过宽限时间后自动收起
    await hover(`document.querySelector('.obg-move')`)
    assert.deepEqual(await page(MENU), { host: 1, sub: 1 })
    await input([{ type: 'mouseMove', x: Math.round((moveRect.x + delRect.right) / 2), y: delRect.y }])
    await sleep(320)
    assert.deepEqual(await page(MENU), { host: 1, sub: 0 })
    await input(key('Escape'))
    assert.deepEqual(await page(MENU), { host: 0, sub: 0 })
  })
  await check('右侧放不下时分组列表向左展开，向左慢速滑过边框同样不消失', async () => {
    await rightClick(row(4))
    await page(`document.querySelector('[data-slot="context-menu-content"][data-state="open"]').style.left = '680px'`)
    await hover(`document.querySelector('.obg-move')`)
    assert.deepEqual(await page(MENU), { host: 1, sub: 1 })
    const hostRect = await rect(`document.querySelector('[data-slot="context-menu-content"][data-state="open"]')`)
    const subRect = await rect(`document.querySelector('.obg-sub')`)
    const moveRect = await rect(`document.querySelector('.obg-move')`)
    const destRect = await rect(pick('内容域'))
    assert.ok(subRect.right <= hostRect.left, `期望子菜单在左侧展开，实际 sub.right=${subRect.right}, host.left=${hostRect.left}`)
    await input([
      { type: 'mouseMove', x: moveRect.left + 2, y: moveRect.y },
      { type: 'mouseMove', x: hostRect.left + 2, y: moveRect.y },
      { type: 'mouseMove', x: hostRect.left - 1, y: moveRect.y },
      { type: 'mouseMove', x: destRect.x, y: destRect.y }
    ])
    assert.deepEqual(await page(MENU), { host: 1, sub: 1 })
    await input(key('Escape'))
    await input(key('Escape'))
    assert.deepEqual(await page(MENU), { host: 0, sub: 0 })
  })
  await check('分组列表打开时 ESC 只关闭分组列表，再按才关闭菜单', async () => {
    await rightClick(row(5 - 1))
    await hover(`document.querySelector('.obg-move')`)
    await input(key('Escape'))
    assert.deepEqual(await page(MENU), { host: 1, sub: 0 })
    await input(key('Escape'))
    assert.deepEqual(await page(MENU), { host: 0, sub: 0 })
  })
  await check('右键新建分组并移入多选的 Bot，随后可直接命名', async () => {
    await page(`[3, 4].forEach(i => document.querySelector('[data-bot-sidebar-entry="local/' + i + '"] [data-worktree-card-surface]').setAttribute('data-worktree-card-selected', 'true'))`)
    await rightClick(row(4))
    assert.equal(await page(`document.querySelector('.obg-move').textContent`), '移动 2 个到分组')
    await hover(`document.querySelector('.obg-move')`)
    await press(pick('新建分组'))
    assert.equal(await page(`document.activeElement.className`), 'obg-input')
    await page(`(() => { const i = document.activeElement; i.value = '临时'; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })) })()`)
    assert.deepEqual((await page(ORDER)).slice(1, 4), ['#临时', '排版', '产品经理'])
    // 还原，后续检查仍使用一个分组
    await page(`document.querySelectorAll('[data-worktree-card-selected]').forEach(n => n.removeAttribute('data-worktree-card-selected'))`)
    const h = await center(`document.querySelectorAll('.obg-head')[1]`)
    assert.ok(h)
    await page(`(() => { const h = [...document.querySelectorAll('.obg-head')].find(x => x.querySelector('.obg-name').textContent === '临时'); h.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true })); const del = () => [...document.querySelectorAll('.obg-menu button')].at(-1).click(); del(); del() })()`)
    assert.equal(await page(`document.querySelectorAll('.obg-head').length`), 2)
  })
  await check('滚动区域沿用 Orca 的细滚动条', async () => {
    assert.equal(await page(`document.querySelector('[data-bot-sidebar-list-slot]').classList.contains('bot-sidebar-scrollbar')`), true)
  })
  await check('搜索时还原列表，清空后恢复分组', async () => {
    await page(`(() => { const i = document.querySelector('[data-bot-sidebar-search] input'); i.value = '选'; i.dispatchEvent(new Event('input', { bubbles: true })) })()`)
    assert.equal(await page(`document.querySelectorAll('.obg-head, [data-obg-on], [data-obg-rows], [data-obg-hidden]').length`), 0)
    await page(`(() => { const i = document.querySelector('[data-bot-sidebar-search] input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })) })()`)
    assert.equal(await page(`document.querySelectorAll('.obg-head').length`), 2)
  })
  await check('列表重建和窗口重载后保持分组', async () => {
    await page(`(state.bots.push({ id: 'local/6', name: '新来的' }), draw())`)
    assert.equal((await page(ORDER)).at(-1), '新来的')
    await page(`setTimeout(() => location.reload(), 50)`)
    await sleep(800)
    assert.deepEqual((await page(ORDER)).slice(0, 2), ['#内容域', '#未分组'])
  })
  const NAV = `[...document.querySelectorAll('.obg-nav[data-group]')].map(n => n.querySelector('.obg-name').textContent + ' ' + n.querySelector('.obg-num').textContent)`
  const ROWS = `[...document.querySelectorAll('.obg-row .obg-info .obg-name')].map(n => n.textContent)`
  const bot = (name) => `[...document.querySelectorAll('.obg-row')].find(r => r.querySelector('.obg-info .obg-name').textContent === '${name}')`
  const nav = (name) => `[...document.querySelectorAll('.obg-nav')].find(r => r.querySelector('.obg-name').textContent === '${name}')`
  const click = async (sel) => { const p = await center(sel); await input([{ type: 'mouseDown', button: 'left', clickCount: 1, x: p.x, y: p.y }, { type: 'mouseUp', button: 'left', clickCount: 1, x: p.x, y: p.y }]) }
  const item = (text) => `[...document.querySelectorAll('.obg-menu button')].find(b => b.textContent.startsWith('${text}'))`
  await check('管理弹窗不聚焦输入框，点遮罩不关闭，名称不带隐藏文字并注明来源', async () => {
    await page(`(state.bots.push({ id: 'far/1', name: '小助手', line: '已断开连接' }, { id: 'local/g', name: '工坊群', group: true }), draw())`)
    await page(`window.__orcaBotGroupsWin.openManager()`)
    assert.equal(await page(`document.activeElement.getAttribute('role')`), 'dialog')
    assert.deepEqual(await page(NAV), ['全部 Bot 8', '内容域 3', '未分组 5'])
    assert.deepEqual(await page(ROWS), ['写稿', '选题', '测试'])
    await click(nav('未分组'))
    assert.deepEqual(await page(`[...document.querySelectorAll('.obg-from')].map(n => n.textContent)`), ['本机', '本机', '本机', '其他设备 · 已断开连接', '群聊'])
    assert.equal(await page(`document.querySelectorAll('.obg-avatar > .size-8').length`), 5)
    await input([{ type: 'mouseDown', button: 'left', clickCount: 1, x: 880, y: 620 }, { type: 'mouseUp', button: 'left', clickCount: 1, x: 880, y: 620 }])
    assert.equal(await page(`document.querySelectorAll('.obg-dialog').length`), 1)
  })
  await check('弹窗中勾选多个 Bot 一起移动，ESC 先关菜单', async () => {
    await click(bot('排版'))
    await click(`${bot('产品经理')}.querySelector('.obg-check')`)
    assert.match(await page(`document.querySelector('.obg-bar').textContent`), /已选 2 个/)
    await click(`document.querySelector('.obg-go')`)
    await shot('manager.png')
    await input(key('Escape'))
    assert.deepEqual(await page(`[document.querySelectorAll('.obg-menu').length, document.querySelectorAll('.obg-dialog').length, document.activeElement.className]`), [0, 1, 'obg-go'])
    await click(`document.querySelector('.obg-go')`)
    await click(item('内容域'))
    assert.deepEqual(await page(NAV), ['全部 Bot 8', '内容域 5', '未分组 3'])
    assert.equal(await page(`document.querySelector('.obg-bar').offsetParent`), null)
  })
  await check('弹窗中把 Bot 拖到左侧分组，不触发勾选', async () => {
    await click(nav('内容域'))
    await input(drag(await center(`${bot('排版')}.querySelector('.obg-info')`), await center(nav('未分组'))))
    assert.deepEqual(await page(NAV), ['全部 Bot 8', '内容域 4', '未分组 4'])
    assert.equal(await page(`document.querySelectorAll('.obg-row.obg-on, .obg-ghost, .obg-drop').length`), 0)
  })
  await check('弹窗中搜索全部分组', async () => {
    await click(`document.querySelector('.obg-search input')`)
    await input([{ type: 'char', keyCode: '排' }])
    assert.deepEqual(await page(ROWS), ['排版'])
    assert.equal(await page(`document.querySelector('.obg-pill').textContent`), '未分组')
    assert.equal(await page(`document.activeElement.type`), 'search')
    await click(nav('全部 Bot'))
    assert.equal((await page(ROWS)).length, 8)
    await shot('manager-all.png')
  })
  await check('弹窗中新建、改名、取消改名、删除分组', async () => {
    await click(nav('新建分组'))
    assert.equal(await page(`document.activeElement === document.querySelector('.obg-title input')`), true)
    await input([{ type: 'char', keyCode: '甲' }, ...key('Enter')])
    assert.deepEqual(await page(NAV), ['全部 Bot 8', '内容域 4', '甲 0', '未分组 4'])
    await click(`document.querySelector('.obg-title input')`)
    await input([{ type: 'char', keyCode: '乙' }, ...key('Escape')])
    assert.deepEqual(await page(`[document.querySelectorAll('.obg-dialog').length, document.querySelector('.obg-title input').value]`), [1, '甲'])
    await click(`document.querySelector('[data-k="分组操作"]')`)
    await click(item('删除分组'))
    await click(item('再次点击确认'))
    assert.deepEqual(await page(NAV), ['全部 Bot 8', '内容域 4', '未分组 4'])
    assert.equal(await page(`document.querySelectorAll('.obg-menu').length`), 0)
    await input(key('Escape'))
    assert.equal(await page(`document.querySelectorAll('.obg-dialog').length`), 0)
  })
  await check('重复注入不产生重复界面，本机配置丢失时用备份恢复', async () => {
    const backup = await page(`window.__orcaBotGroupsWin.getConfig()`)
    await page(`localStorage.clear()`)
    await runInMain(pid, mainExpression({ source: await rendererSource({ backup }) }))
    assert.equal(await page(`document.querySelectorAll('.obg-head').length`), 2)
    assert.deepEqual(await page(`window.__orcaBotGroupsWin.getConfig()`), backup)
  })
  await check('还原后不留痕迹，重载也不再出现', async () => {
    await runInMain(pid, mainExpression({ remove: true }))
    const left = `document.querySelectorAll('.obg-head, [data-obg-on], [data-obg-rows], [data-obg-hidden], .bot-sidebar-scrollbar').length + document.adoptedStyleSheets.length + [...document.querySelectorAll('[data-index]')].filter(n => n.style.order).length`
    assert.equal(await page(left), 0)
    await page(`setTimeout(() => location.reload(), 50)`)
    await sleep(800)
    assert.equal(await page(left), 0)
  })
  await check('页面脚本报错时宿主不退出，调试端口已关闭', async () => {
    await assert.rejects(page(`(() => { throw new Error('boom') })()`))
    await sleep(800)
    await assert.rejects(fetch('http://127.0.0.1:9229/json/list'))
  })
  console.log(`全部 ${passed} 项通过`)
} finally {
  child.kill()
  await sleep(500)
  try { rmSync(data, { recursive: true, force: true }) } catch {}
}
