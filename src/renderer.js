import { UNGROUPED, addGroup, emptyConfig, inCorridor, layout, moveBot, moveBots, moveGroup, neighbor, normalize, removeGroup, renameGroup, setCollapsed } from './model.js'

// 在 Orca 窗口内运行的分组界面
// 只增加自己的节点、标记属性和样式，不移动也不删除 Orca 的节点

const STORE_KEY = 'orcaBotGroupsWin.v1'
// Orca 为 Bots 列表定义的细滚动条样式，滚动改到外层后由外层沿用
const SCROLLBAR = 'bot-sidebar-scrollbar'

// 管理弹窗使用的图标路径
const ICONS = {
  all: ['M4.5 3h4A1.5 1.5 0 0 1 10 4.5v4A1.5 1.5 0 0 1 8.5 10h-4A1.5 1.5 0 0 1 3 8.5v-4A1.5 1.5 0 0 1 4.5 3Z', 'M15.5 3h4A1.5 1.5 0 0 1 21 4.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 14 8.5v-4A1.5 1.5 0 0 1 15.5 3Z', 'M4.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 8.5 21h-4A1.5 1.5 0 0 1 3 19.5v-4A1.5 1.5 0 0 1 4.5 14Z', 'M15.5 14h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5Z'],
  group: ['M4 20a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4l2 3h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2Z'],
  inbox: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.5 5 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-7Z'],
  search: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z', 'm20 20-4-4'],
  plus: ['M12 5v14', 'M5 12h14'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  close: ['M18 6 6 18', 'M6 6l12 12'],
  check: ['m5 12 5 5L20 7'],
  down: ['m6 9 6 6 6-6'],
  up: ['m18 15-6-6-6 6']
}

const CSS = `
[data-bot-sidebar-list-slot][data-obg-on] { overflow-x: hidden; overflow-y: auto; }
[data-bot-sidebar-list][data-obg-on] { overflow: visible !important; flex: none !important; max-height: none !important; }
[data-obg-rows] { display: flex !important; flex-direction: column; }
[data-obg-rows] > * { min-width: 0; flex-shrink: 0; }
[data-obg-rows] > [data-obg-hidden] { height: 1px !important; margin-bottom: -1px !important; overflow: hidden !important; visibility: hidden !important; }
.obg-head { display: flex; align-items: center; gap: 6px; height: 28px; margin: 2px 0 2px 4px; padding: 0 4px; border-radius: 6px; cursor: pointer; user-select: none; outline: none; font-size: 12px; font-weight: 600; color: var(--muted-foreground); }
.obg-head:hover, .obg-head.obg-menu-open { background: var(--worktree-sidebar-accent, var(--accent)); color: var(--foreground); }
.obg-head:focus-visible { box-shadow: 0 0 0 2px var(--ring); }
.obg-head.obg-drop { box-shadow: inset 0 0 0 1.5px var(--ring); background: var(--worktree-sidebar-accent, var(--accent)); }
.obg-chevron { width: 14px; height: 14px; flex: none; transition: transform .12s; }
.obg-head[aria-expanded="true"] .obg-chevron { transform: rotate(90deg); }
.obg-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.obg-count { flex: none; min-width: 18px; padding: 0 5px; border-radius: 9px; background: color-mix(in srgb, var(--foreground) 9%, transparent); font-size: 11px; line-height: 18px; text-align: center; font-variant-numeric: tabular-nums; }
.obg-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--color-orange-500, #f97316); }
.obg-more { margin-left: auto; }
.obg-icon { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 22px; height: 22px; padding: 0; border: 0; border-radius: 5px; background: none; color: inherit; cursor: pointer; font: inherit; line-height: 1; }
.obg-icon:hover:not(:disabled) { background: color-mix(in srgb, var(--foreground) 10%, transparent); }
.obg-icon:disabled { opacity: .3; cursor: default; }
.obg-head .obg-more { opacity: 0; }
.obg-head:hover .obg-more, .obg-head:focus-within .obg-more, .obg-head.obg-menu-open .obg-more { opacity: 1; }
.obg-input { min-width: 0; flex: 1; height: 24px; padding: 0 6px; border: 1px solid var(--border); border-radius: 5px; background: var(--background); color: var(--foreground); font: inherit; font-weight: 400; outline: none; }
.obg-input:focus { border-color: var(--ring); }
.obg-line { position: fixed; z-index: 2147483000; height: 2px; border-radius: 1px; background: var(--primary); pointer-events: none; }
.obg-dragging { opacity: .45; }
.obg-menu { position: fixed; z-index: 2147483000; min-width: 168px; padding: 4px; border: 1px solid var(--border); border-radius: 8px; background: var(--popover); color: var(--popover-foreground); box-shadow: 0 8px 24px rgb(0 0 0 / .16); font-size: 13px; outline: none; }
.obg-menu button { display: block; width: 100%; padding: 6px 10px; border: 0; border-radius: 5px; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; outline: none; }
.obg-menu button:hover:not(:disabled), .obg-menu button:focus { background: var(--accent); }
.obg-menu button:disabled { opacity: .4; cursor: default; }
.obg-sub { max-height: min(360px, calc(100vh - 16px)); max-width: 260px; overflow-y: auto; pointer-events: auto; }
.obg-sub button { display: flex; align-items: center; gap: 8px; }
.obg-sub button > .obg-name { flex: 1; }
.obg-move { cursor: pointer; }
.obg-move:hover, .obg-move.obg-open { background: var(--accent); color: var(--accent-foreground, var(--foreground)); }
.obg-move > span { flex: 1; }
.obg-menu hr { margin: 4px; border: 0; border-top: 1px solid var(--border); }
.obg-danger { color: var(--destructive) !important; }
.obg-mask { position: fixed; inset: 0; z-index: 2147482000; display: flex; align-items: center; justify-content: center; background: rgb(0 0 0 / .4); -webkit-app-region: no-drag; }
.obg-dialog { --obg-hover: color-mix(in srgb, var(--foreground) 5%, transparent); --obg-on: color-mix(in srgb, var(--foreground) 9%, transparent); --obg-faint: color-mix(in srgb, var(--muted-foreground) 72%, transparent); display: grid; grid-template-columns: 212px 1fr; width: min(780px, calc(100vw - 48px)); height: min(520px, calc(100vh - 48px)); overflow: hidden; border-radius: 16px; background: var(--popover); color: var(--popover-foreground); box-shadow: 0 0 0 1px color-mix(in srgb, var(--foreground) 9%, transparent), 0 24px 60px -12px rgb(0 0 0 / .35); font-size: 13px; outline: none; }
:is(.obg-dialog, .obg-sub) ::-webkit-scrollbar, .obg-sub::-webkit-scrollbar { width: 8px; }
:is(.obg-dialog, .obg-sub) ::-webkit-scrollbar-track, .obg-sub::-webkit-scrollbar-track { background: transparent; }
:is(.obg-dialog, .obg-sub) ::-webkit-scrollbar-thumb, .obg-sub::-webkit-scrollbar-thumb { border: 1.5px solid transparent; border-radius: 9999px; background: color-mix(in srgb, var(--muted-foreground) 32%, transparent) padding-box; }
.obg-dialog [hidden] { display: none !important; }
.obg-dialog button { font: inherit; color: inherit; }
.obg-dialog :is(button, input):focus-visible { outline: 2px solid var(--ring); outline-offset: 1px; }
.obg-dialog svg { width: 16px; height: 16px; flex: none; }
.obg-rail { display: flex; flex-direction: column; min-height: 0; padding: 18px 10px 10px; border-right: 1px solid var(--border); background: color-mix(in srgb, var(--foreground) 3%, transparent); }
.obg-rail h2 { margin: 0 10px 14px; font-size: 15px; font-weight: 600; }
.obg-groups { display: flex; flex: 1; flex-direction: column; gap: 2px; min-height: 0; overflow-y: auto; }
.obg-nav { display: flex; align-items: center; gap: 8px; flex: none; width: 100%; height: 36px; padding: 0 10px; border: 0; border-radius: 9px; background: none; text-align: left; cursor: pointer; transition: background .12s; }
.obg-nav:hover { background: var(--obg-hover); }
.obg-nav[aria-current="true"] { background: var(--obg-on); font-weight: 500; }
.obg-nav.obg-drop { box-shadow: inset 0 0 0 1.5px var(--foreground); }
.obg-nav svg, .obg-num { color: var(--obg-faint); }
.obg-nav .obg-name { flex: 1; }
.obg-num { font-size: 12px; font-weight: 400; font-variant-numeric: tabular-nums; }
.obg-rule { flex: none; height: 1px; margin: 8px 10px; background: var(--border); }
.obg-new { margin-top: 6px; color: var(--muted-foreground); }
.obg-main { position: relative; display: flex; flex-direction: column; min-width: 0; min-height: 0; }
.obg-top { display: flex; align-items: center; gap: 4px; padding: 16px 14px 12px 22px; }
.obg-title { flex: 1; min-width: 0; height: 30px; font-size: 17px; font-weight: 600; line-height: 30px; }
.obg-title input { width: 100%; max-width: 260px; height: 30px; margin-left: -8px; padding: 0 8px; border: 0; border-radius: 7px; background: transparent; color: inherit; font: inherit; text-overflow: ellipsis; }
.obg-title input:hover, .obg-title input:focus { background: var(--obg-hover); }
.obg-dialog .obg-icon { width: 28px; height: 28px; border-radius: 8px; color: var(--muted-foreground); }
.obg-search { display: flex; align-items: center; gap: 8px; flex: none; height: 32px; margin: 0 22px 8px; padding: 0 10px; border-radius: 9px; background: var(--obg-hover); color: var(--obg-faint); }
.obg-search:focus-within { box-shadow: 0 0 0 1.5px var(--ring); }
.obg-search input { width: 100%; min-width: 0; border: 0; background: none; color: var(--foreground); font: inherit; outline: none !important; }
.obg-search input::placeholder { color: var(--obg-faint); }
.obg-list { flex: 1; min-height: 0; padding: 2px 12px 76px; overflow-y: auto; }
.obg-row { display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 10px; border-radius: 11px; cursor: default; user-select: none; transition: background .12s; }
.obg-row:hover { background: var(--obg-hover); }
.obg-row.obg-on { background: var(--obg-on); }
.obg-check { display: grid; place-items: center; flex: none; width: 18px; height: 18px; padding: 0; border: 0; border-radius: 6px; background: none; box-shadow: inset 0 0 0 1.5px var(--obg-faint); cursor: pointer; }
.obg-check svg { width: 12px; height: 12px; stroke-width: 3; visibility: hidden; }
.obg-check[aria-checked="true"] { background: var(--primary); color: var(--primary-foreground, var(--background)); box-shadow: none; }
.obg-check[aria-checked="true"] svg { visibility: visible; }
.obg-avatar { display: grid; place-items: center; flex: none; width: 32px; height: 32px; border-radius: 8px; background: var(--obg-on); font-weight: 600; pointer-events: none; }
.obg-avatar > * { margin: 0 !important; }
.obg-avatar:has(> *) { background: none; }
.obg-info { display: flex; flex: 1; flex-direction: column; gap: 1px; min-width: 0; }
.obg-info .obg-name { font-size: 13.5px; font-weight: 500; }
.obg-info .obg-from { overflow: hidden; color: var(--muted-foreground); font-size: 12px; text-overflow: ellipsis; white-space: nowrap; }
.obg-pill { display: inline-flex; align-items: center; gap: 4px; flex: none; max-width: 150px; height: 28px; padding: 0 8px 0 10px; border: 0; border-radius: 8px; background: none; color: var(--muted-foreground) !important; font-size: 12.5px !important; cursor: pointer; }
.obg-pill svg { width: 13px; height: 13px; }
.obg-pill:hover { background: var(--popover); color: var(--foreground) !important; box-shadow: 0 0 0 1px var(--border); }
.obg-pill.obg-quiet { opacity: 0; }
.obg-row:hover .obg-quiet, .obg-row:focus-within .obg-quiet { opacity: 1; }
.obg-bar { position: absolute; bottom: 16px; left: 50%; display: flex; align-items: center; gap: 4px; height: 44px; padding: 0 6px 0 16px; border-radius: 13px; background: var(--primary); color: var(--primary-foreground, var(--background)); box-shadow: 0 10px 30px -6px rgb(0 0 0 / .4); transform: translateX(-50%); white-space: nowrap; }
.obg-bar button { display: flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 0; border-radius: 9px; background: none; cursor: pointer; }
.obg-bar .obg-go { margin-left: 10px; background: var(--primary-foreground, var(--background)); color: var(--primary); font-weight: 500; }
.obg-bar .obg-cancel { opacity: .75; }
.obg-bar .obg-cancel:hover { opacity: 1; }
.obg-empty { display: grid; place-content: center; justify-items: center; gap: 6px; height: 100%; color: var(--muted-foreground); text-align: center; }
.obg-empty b { color: var(--foreground); font-size: 14px; font-weight: 500; }
.obg-ghost { position: fixed; z-index: 2147483000; padding: 6px 12px; border-radius: 9px; background: var(--primary); color: var(--primary-foreground, var(--background)); box-shadow: 0 8px 24px rgb(0 0 0 / .25); font-size: 12.5px; pointer-events: none; }
@media (max-width: 640px) { .obg-dialog { grid-template-columns: 150px 1fr; } }
@media (prefers-reduced-motion: reduce) { .obg-dialog * { transition: none !important; } }
`

/** 启动分组界面；重复调用时先清理旧实例，返回当前状态 */
export function startBotGroups({ backup = null } = {}) {
  window.__orcaBotGroupsWin?.dispose()

  const abort = new AbortController()
  const isMac = /Mac/i.test(navigator.platform || navigator.userAgent)
  const on = (target, type, fn, capture = true) => target.addEventListener(type, fn, { capture, signal: abort.signal })
  const log = (...args) => console.info('[Bot 分组]', ...args)
  const sheet = new CSSStyleSheet()
  sheet.replaceSync(CSS)
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]

  let config = load()
  let sections = []
  let view = null
  let observed = null
  let frame = 0
  let menu = null
  let manager = null
  let renaming = null
  let drag = null
  let target = null
  let sub = null
  const heads = new Map()

  /** 读取本机配置，缺失或损坏时使用插件备份 */
  function load() {
    try {
      const text = localStorage.getItem(STORE_KEY)
      if (text) return normalize(JSON.parse(text))
    } catch (e) {
      log('配置读取失败，改用备份', e)
    }
    return backup ? normalize(backup) : emptyConfig()
  }

  /** 保存新配置并刷新界面 */
  function commit(next) {
    config = next
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(config))
    } catch (e) {
      log('配置保存失败', e)
    }
    apply()
    manager?.render()
  }

  /** 创建节点，props 中的 class、text 与 on* 分别处理，其余作为属性 */
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag)
    for (const [k, v] of Object.entries(props)) {
      if (v === undefined || v === false) continue
      if (k === 'class') node.className = v
      else if (k === 'text') node.textContent = v
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v)
      else node.setAttribute(k, v === true ? '' : v)
    }
    node.append(...children)
    return node
  }

  /** 创建线条图标，paths 为各段路径 */
  function icon(className, ...paths) {
    const ns = 'http://www.w3.org/2000/svg'
    const svg = document.createElementNS(ns, 'svg')
    for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: className, 'aria-hidden': 'true' })) svg.setAttribute(k, v)
    for (const d of paths) {
      const path = document.createElementNS(ns, 'path')
      path.setAttribute('d', d)
      svg.append(path)
    }
    return svg
  }

  /** 读取 Bots 列表；列表不存在、正在搜索或结构不符时返回空 */
  function readView() {
    const list = document.querySelector('[data-bot-sidebar-list]')
    const slot = list?.closest('[data-bot-sidebar-list-slot]')
    if (!slot || list.hasAttribute('data-bot-window-chat-list') || list.closest('[data-bot-sidebar-list-under-results]')) return null
    if (document.querySelector('[data-bot-sidebar-search] input')?.value) return null
    const first = list.querySelector('[data-index] [data-bot-sidebar-entry]')?.closest('[data-index]')
    if (!first) return null
    const holder = first.parentElement
    const rows = new Map()
    for (const row of holder.children) {
      const key = row.querySelector?.('[data-bot-sidebar-entry]')?.getAttribute('data-bot-sidebar-entry')
      if (key && row.hasAttribute('data-index')) rows.set(key, row)
    }
    return { slot, list, holder, rows }
  }

  /** 取得 Bot 名称，去掉 Orca 给读屏软件用的「未读：」等隐藏文字，读不到时返回占位文字 */
  function botName(key) {
    const row = view?.rows.get(key)
    const title = row?.querySelector('[data-worktree-title-inline-rename]')?.cloneNode(true)
    title?.querySelectorAll('.sr-only').forEach((n) => n.remove())
    return title?.textContent.trim() || row?.textContent.trim().slice(0, 30) || '未命名 Bot'
  }

  /** 复制 Bot 在侧边栏中的头像，读不到时使用名称首字 */
  function botAvatar(key) {
    const source = view?.rows.get(key)?.querySelector('[data-worktree-card-surface] .size-8')
    if (!source) return el('span', { class: 'obg-avatar', 'aria-hidden': 'true', text: [...botName(key)][0] })
    const copy = source.cloneNode(true)
    for (const n of [copy, ...copy.querySelectorAll('[id]')]) n.removeAttribute('id')
    return el('span', { class: 'obg-avatar', 'aria-hidden': 'true' }, copy)
  }

  /** 说明是群聊，还是来自本机或其他设备的 Bot，其他设备断开时一并注明 */
  function botSource(key) {
    const card = view?.rows.get(key)?.querySelector('[data-worktree-card-surface]')
    if (card?.querySelector('[data-testid="bot-group-faces"]')) return '群聊'
    if (key.startsWith('local/')) return '本机'
    const text = card?.textContent ?? ''
    return /已断开连接|离线|disconnected|offline/i.test(text) ? '其他设备 · 已断开连接' : '其他设备'
  }

  /** 判断 Bot 是否有未读或等待处理的内容 */
  function needsAttention(key) {
    return !!view?.rows.get(key)?.querySelector('.text-agent-question, .bg-agent-question, [data-worktree-title-inline-rename].font-semibold')
  }

  /** 取得当前打开的 Bot */
  function activeKey() {
    for (const [key, row] of view?.rows ?? []) {
      const card = row.querySelector('[data-worktree-card-active]')
      if (card && card.getAttribute('data-worktree-card-active') !== 'false') return key
    }
    return null
  }

  /** 移除加在列表上的标题、标记和顺序，恢复 Orca 原样 */
  function clearView() {
    for (const head of heads.values()) head.remove()
    heads.clear()
    for (const name of ['data-obg-on', 'data-obg-rows', 'data-obg-hidden']) for (const n of document.querySelectorAll(`[${name}]`)) n.removeAttribute(name)
    if (view) for (const row of view.holder.children) row.style.removeProperty('order')
    view?.slot.classList.remove(SCROLLBAR)
    view = null
    sections = []
  }

  /** 创建分组标题并绑定折叠、菜单操作 */
  function createHead(id) {
    const name = el('span', { class: 'obg-name' })
    const count = el('span', { class: 'obg-count' })
    const dot = el('span', { class: 'obg-dot', title: '有 Bot 需要处理', hidden: true })
    const more = el('button', { class: 'obg-icon obg-more', type: 'button', 'aria-label': '分组操作', text: '⋯' })
    const head = el('div', { class: 'obg-head', role: 'button', tabindex: '0', 'data-obg-group': id }, icon('obg-chevron', 'm9 18 6-6-6-6'), name, count, dot, more)
    const toggle = () => commit(setCollapsed(config, id, head.getAttribute('aria-expanded') === 'true'))
    head.addEventListener('click', (e) => {
      e.stopPropagation()
      if (more.contains(e.target)) {
        const r = more.getBoundingClientRect()
        openMenu(id, r.left, r.bottom + 4)
      } else if (renaming !== id) toggle()
    })
    head.addEventListener('keydown', (e) => {
      if (e.target !== head || (e.key !== 'Enter' && e.key !== ' ')) return
      e.preventDefault()
      e.stopPropagation()
      toggle()
    })
    head.addEventListener('contextmenu', (e) => {
      if (renaming === id) return
      e.preventDefault()
      e.stopPropagation()
      openMenu(id, e.clientX, e.clientY)
    })
    return head
  }

  /** 仅在内容变化时写入，避免触发多余的页面更新 */
  function setText(node, text) {
    if (node.textContent !== text) node.textContent = text
  }

  /** 仅在顺序变化时写入 */
  function setOrder(node, value) {
    if (node.style.order !== String(value)) node.style.order = String(value)
  }

  /** 根据当前列表与配置刷新分组显示 */
  function apply() {
    try {
      const next = readView()
      if (!next) return void (view && clearView())
      if (view && view.holder !== next.holder) clearView()
      view = next
      sections = layout(config, [...view.rows.keys()])
      for (const n of [view.slot, view.list]) n.toggleAttribute('data-obg-on', true)
      view.holder.toggleAttribute('data-obg-rows', true)
      if (!view.slot.classList.contains(SCROLLBAR)) view.slot.classList.add(SCROLLBAR)

      const shown = sections.filter((s) => s.id !== UNGROUPED || s.bots.length > 0 || config.groups.length === 0)
      for (const [id, head] of heads) {
        if (shown.some((s) => s.id === id)) continue
        head.remove()
        heads.delete(id)
      }
      let order = 1
      for (const s of shown) {
        let head = heads.get(s.id)
        if (!head) heads.set(s.id, (head = createHead(s.id)))
        if (head.parentElement !== view.holder) view.holder.append(head)
        setOrder(head, order++)
        head.setAttribute('aria-expanded', String(!s.collapsed))
        if (renaming !== s.id) setText(head.querySelector('.obg-name'), s.name)
        setText(head.querySelector('.obg-count'), String(s.bots.length))
        head.querySelector('.obg-dot').hidden = !(s.collapsed && s.bots.some(needsAttention))
        for (const key of s.bots) {
          const row = view.rows.get(key)
          setOrder(row, order++)
          // 折叠后保留 1px 高度，Orca 的虚拟列表才不会把它当作空行跳过
          row.toggleAttribute('data-obg-hidden', s.collapsed)
        }
      }
      // 虚拟列表的占位块和非 Bot 行保持在首尾
      let before = true
      for (const child of view.holder.children) {
        if (child.classList.contains('obg-head')) continue
        if (child.querySelector('[data-bot-sidebar-entry]')) before = false
        else setOrder(child, before ? 0 : order)
      }
      manager?.sync()
    } catch (e) {
      log('分组显示失败，已还原列表', e)
      clearView()
    } finally {
      observer.takeRecords()
    }
  }

  /** 合并同一帧内的多次刷新请求 */
  function schedule() {
    if (!frame) frame = requestAnimationFrame(() => ((frame = 0), watchList(), apply()))
  }

  const observer = new MutationObserver(schedule)
  // 全局观察只用于发现列表被重建，回调开销保持最小
  const finder = new MutationObserver(() => {
    if (!observed?.isConnected) schedule()
    if (sub && (!sub.host.isConnected || sub.host.getAttribute('data-state') === 'closed')) closeSub()
    if (target) extendHostMenu()
  })

  /** 监听 Bots 区域的变化，区域被重建后重新绑定 */
  function watchList() {
    const slot = document.querySelector('[data-bot-sidebar-list-slot]')
    const area = slot?.closest('[data-sidebar-bots-split]') ?? slot?.parentElement ?? null
    if (area === observed && area?.isConnected) return
    observer.disconnect()
    observed = area
    if (area) observer.observe(area, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'data-bot-sidebar-entry', 'data-worktree-card-active', 'data-bot-sidebar-list-under-results'] })
  }

  /** 生成新分组编号 */
  const newId = () => `g-${crypto.randomUUID()}`

  /** 在指定分组后新建分组，并立即进入命名 */
  function createGroup(afterId) {
    const id = newId()
    commit(addGroup(config, id, '新分组', afterId))
    startRename(id)
  }

  /** 在标题上直接编辑分组名：回车或失焦保存，ESC 取消 */
  function startRename(id) {
    const head = heads.get(id)
    const group = config.groups.find((g) => g.id === id)
    if (!head || !group) return
    renaming = id
    const label = head.querySelector('.obg-name')
    const input = el('input', { class: 'obg-input', maxlength: '40', 'aria-label': '分组名称' })
    input.value = group.name
    let done = false
    /** 结束编辑，save 为真时保存名称 */
    const finish = (save) => {
      if (done) return
      done = true
      renaming = null
      input.replaceWith(label)
      commit(save ? renameGroup(config, id, input.value) : config)
    }
    input.addEventListener('keydown', (e) => {
      e.stopPropagation()
      if (e.isComposing) return
      if (e.key === 'Enter') finish(true)
      if (e.key === 'Escape') finish(false)
    })
    input.addEventListener('blur', () => finish(true))
    label.replaceWith(input)
    input.focus()
    input.select()
  }

  /** 把删除按钮改成二次确认，再次点击才执行 */
  function confirmDelete(button, id, after) {
    if (button.dataset.sure) {
      commit(removeGroup(config, id))
      log('已删除分组')
      after?.()
      return
    }
    button.dataset.sure = '1'
    button.textContent = '再次点击确认'
    button.classList.add('obg-danger')
    button.style.width = 'auto'
  }

  /** 关闭分组菜单，焦点仍在菜单内时还给打开它的按钮 */
  function closeMenu() {
    if (!menu) return
    const { node, id, from } = menu
    const focused = node.contains(document.activeElement)
    menu = null
    node.remove()
    heads.get(id)?.classList.remove('obg-menu-open')
    if (focused && from?.isConnected) from.focus()
    if (manager && !manager.dialog.contains(document.activeElement)) manager.dialog.focus()
  }

  /** 创建菜单项，点击后先关闭菜单再执行；current 为真时显示勾选并禁用 */
  function menuItem(text, run, { disabled = false, current = false } = {}) {
    return el('button', { type: 'button', role: 'menuitem', disabled: disabled || current, onclick: () => (closeMenu(), run()) }, el('span', { class: 'obg-name', text }), current ? '✓' : '')
  }

  /** 把菜单显示在指定位置并限制在窗口内，above 为真时显示在该位置上方 */
  function showMenu(node, x, y, { id = null, from = null, above = false } = {}) {
    document.body.append(node)
    const r = node.getBoundingClientRect()
    const top = above ? y - r.height : y
    node.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`
    node.style.top = `${Math.max(8, Math.min(top, innerHeight - r.height - 8))}px`
    heads.get(id)?.classList.add('obg-menu-open')
    menu = { node, id, from }
    node.focus()
  }

  /** 在指定位置打开分组菜单，并限制在窗口内 */
  function openMenu(id, x, y) {
    closeMenu()
    const at = config.groups.findIndex((g) => g.id === id)
    const real = at >= 0
    const item = (text, run, disabled = false) => menuItem(text, run, { disabled })
    const node = el('div', { class: 'obg-menu', role: 'menu', tabindex: '-1' })
    if (real) node.append(item('重命名分组', () => startRename(id)))
    node.append(item('新建分组', () => createGroup(id)))
    if (real) node.append(item('上移分组', () => commit(moveGroup(config, id, -1)), at === 0), item('下移分组', () => commit(moveGroup(config, id, 1)), at === config.groups.length - 1))
    node.append(el('hr'), item('全部折叠', () => commit(setCollapsed(config, null, true))), item('全部展开', () => commit(setCollapsed(config, null, false))), item('管理分组…', () => openManager(id)))
    if (real) node.append(el('hr'), el('button', { type: 'button', role: 'menuitem', class: 'obg-danger', text: '删除分组', onclick: (e) => confirmDelete(e.currentTarget, id, closeMenu) }))
    showMenu(node, x, y, { id })
  }

  /** 记录右键点中的 Bot；点中的是多选中的一个时，记录全部选中的 Bot */
  function onContextmenu(e) {
    closeSub()
    target = null
    const row = view && e.target instanceof Element ? e.target.closest('[data-worktree-card-surface]')?.closest('[data-index]') : null
    if (!row) return
    const keys = sections.flatMap((s) => s.bots)
    const key = keys.find((k) => view.rows.get(k) === row)
    if (!key) return
    const selected = keys.filter((k) => (view.rows.get(k).querySelector('[data-worktree-card-selected]')?.getAttribute('data-worktree-card-selected') ?? 'false') !== 'false')
    target = { keys: selected.includes(key) ? selected : [key], until: performance.now() + 1500 }
  }

  /** 取消待执行的分组列表收起定时器 */
  function cancelSubClose() {
    if (!sub?.timer) return
    clearTimeout(sub.timer)
    sub.timer = 0
    sub.timerMode = null
  }

  /** 安排延迟收起分组列表：grace 模式随斜向移动续期（含总上限），fast 模式不重复重置 */
  function scheduleSubClose(mode) {
    if (!sub) return
    const now = performance.now()
    if (mode === 'grace') {
      if (!sub.graceUntil) sub.graceUntil = now + 1200
      const remain = sub.graceUntil - now
      if (remain <= 0) mode = 'fast'
      else {
        cancelSubClose()
        sub.timerMode = 'grace'
        sub.timer = setTimeout(closeSub, Math.min(300, remain))
        return
      }
    }
    if (sub.timerMode === 'fast') return
    cancelSubClose()
    sub.timerMode = 'fast'
    sub.timer = setTimeout(closeSub, 80)
  }

  /** 在 Orca 的 Bot 右键菜单中加入「移动到分组」，放在最后一组操作之前 */
  function extendHostMenu() {
    if (performance.now() > target.until) return void (target = null)
    const host = [...document.querySelectorAll('[data-slot="context-menu-content"][data-state="open"]')].at(-1)
    if (!host || host.querySelector('.obg-move')) return
    const { keys } = target
    target = null
    const sample = host.querySelector('[role="menuitem"]')
    const item = el('div', { class: `${sample?.className ?? ''} obg-move`, role: 'menuitem', 'aria-haspopup': 'menu' }, icon('size-4 shrink-0 text-muted-foreground', 'M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2', 'M2 13h10', 'm9 16 3-3-3-3'), el('span', { text: keys.length > 1 ? `移动 ${keys.length} 个到分组` : '移动到分组' }), icon('size-4 shrink-0 text-muted-foreground', 'm9 18 6-6-6-6'))
    /** 保持当前子菜单打开并刷新安全走廊锚点 */
    const keepSub = (e, open = false) => {
      if (open) openSub(host, item, keys)
      if (!sub || sub.item !== item) return
      cancelSubClose()
      sub.graceUntil = 0
      if (e && e.type !== 'click') sub.anchor = { x: e.clientX, y: e.clientY }
    }
    /** 仅在指针真正移到其他菜单项时，结合安全走廊决定是否收起分组列表 */
    const onHostPointer = (e) => {
      if (!sub || sub.host !== host || item.contains(e.target)) return
      const over = e.target instanceof Element ? e.target.closest('[role="menuitem"]') : null
      if (!over || over === item) return
      const safe = inCorridor({ x: e.clientX, y: e.clientY }, sub.anchor, sub.node.getBoundingClientRect(), sub.side)
      scheduleSubClose(safe ? 'grace' : 'fast')
    }
    item.addEventListener('pointerenter', (e) => keepSub(e, true))
    item.addEventListener('pointermove', (e) => keepSub(e, false))
    item.addEventListener('click', (e) => (e.stopPropagation(), keepSub(e, true)))
    host.addEventListener('pointerover', onHostPointer)
    host.addEventListener('pointermove', onHostPointer)
    const line = [...host.querySelectorAll('[role="separator"]')].at(-1)
    if (line) line.before(line.cloneNode(), item)
    else host.append(item)
  }

  /** 收起分组列表 */
  function closeSub() {
    if (!sub) return
    cancelSubClose()
    sub.node.remove()
    sub.item.classList.remove('obg-open')
    sub = null
  }

  /** 在菜单项旁展开分组列表，右侧放不下时改到左侧 */
  function openSub(host, item, keys) {
    if (sub?.item === item) return
    closeSub()
    const present = [...(view?.rows.keys() ?? [])]
    const choose = (text, run, current = false) => el('button', { type: 'button', role: 'menuitem', disabled: current, onclick: run }, el('span', { class: 'obg-name', text }), current ? '✓' : '')
    const node = el(
      'div',
      { class: 'obg-menu obg-sub', role: 'menu' },
      ...sections.map((s) => choose(s.name, () => closeHostMenu(host).then(() => commit(moveBots(config, present, keys, s.id))), keys.every((k) => s.bots.includes(k)))),
      el('hr'),
      choose('新建分组并移入…', () => {
        const id = newId()
        closeHostMenu(host).then(() => {
          commit(moveBots(addGroup(config, id, '新分组'), present, keys, id))
          startRename(id)
        })
      })
    )
    const enterSub = () => {
      if (!sub || sub.node !== node) return
      cancelSubClose()
      sub.anchor = null
      sub.graceUntil = 0
    }
    node.addEventListener('pointerenter', enterSub)
    node.addEventListener('pointermove', enterSub)
    document.body.append(node)
    const h = host.getBoundingClientRect()
    const a = item.getBoundingClientRect()
    const r = node.getBoundingClientRect()
    const side = h.right + r.width + 8 <= innerWidth ? 'right' : 'left'
    node.style.left = `${side === 'right' ? h.right + 2 : Math.max(8, h.left - r.width - 2)}px`
    node.style.top = `${Math.max(8, Math.min(a.top - 4, innerHeight - r.height - 8))}px`
    item.classList.add('obg-open')
    sub = { node, item, host, side, anchor: null, timer: 0, timerMode: null, graceUntil: 0 }
  }

  /** 用 ESC 关闭 Orca 的菜单，等它移除并归还焦点后再继续，避免打断随后的命名 */
  async function closeHostMenu(host) {
    closeSub()
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))
    for (let i = 0; i < 40 && host.isConnected; i++) await new Promise((r) => setTimeout(r, 25))
    await new Promise((r) => setTimeout(r, 50))
  }

  /** 关闭管理弹窗 */
  function closeManager() {
    manager?.node.remove()
    manager = null
  }

  /** 打开管理弹窗：左侧选择分组，右侧管理该分组中的 Bot；groupId 为打开时选中的分组 */
  function openManager(groupId = null) {
    closeMenu()
    if (manager) return manager.dialog.focus()
    let current = groupId ?? config.groups[0]?.id ?? UNGROUPED
    let query = ''
    let signature = ''
    const selected = new Set()
    const present = () => [...(view?.rows.keys() ?? [])]
    const all = () => sections.flatMap((s) => s.bots.map((key) => ({ key, group: s.id, groupName: s.name })))
    const button = (className, label, name, run, props = {}) => el('button', { class: className, type: 'button', 'aria-label': label, 'data-k': label, onclick: run, ...props }, icon('', ...ICONS[name]))

    const groups = el('div', { class: 'obg-groups' })
    const title = el('div', { class: 'obg-title' })
    const actions = button('obg-icon', '分组操作', 'more', () => openActions())
    const search = el('input', { type: 'search', placeholder: '搜索全部 Bot', 'aria-label': '搜索全部 Bot', oninput: () => ((query = search.value.trim().toLowerCase()), render()) })
    const list = el('div', { class: 'obg-list' })
    const bar = el('div', { class: 'obg-bar', role: 'toolbar', 'aria-label': '批量操作' })
    const dialog = el(
      'div',
      { class: 'obg-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': '管理分组', tabindex: '-1' },
      el('nav', { class: 'obg-rail', 'aria-label': '分组' }, el('h2', { text: '管理分组' }), groups, el('button', { class: 'obg-nav obg-new', type: 'button', onclick: () => create() }, icon('', ...ICONS.plus), el('span', { class: 'obg-name', text: '新建分组' }))),
      el('section', { class: 'obg-main' }, el('div', { class: 'obg-top' }, title, actions, button('obg-icon', '关闭', 'close', closeManager)), el('label', { class: 'obg-search' }, icon('', ...ICONS.search), search), list, bar)
    )

    /** 切换左侧选中的分组，同时清空搜索和勾选 */
    function select(id) {
      current = id
      query = search.value = ''
      selected.clear()
      list.scrollTop = 0
      render()
    }

    /** 新建分组并移入 keys 中的 Bot，随后直接编辑名称 */
    function create(keys = []) {
      const id = newId()
      commit(moveBots(addGroup(config, id, '新分组'), present(), keys, id))
      select(id)
      const input = title.querySelector('input')
      input?.focus()
      input?.select()
    }

    /** 把 Bot 移到指定分组并清空勾选 */
    function move(keys, id) {
      selected.clear()
      commit(moveBots(config, present(), keys, id))
    }

    /** 打开分组选择菜单，批量操作时显示在操作条上方 */
    function openMove(from, keys) {
      closeMenu()
      const node = el('div', { class: 'obg-menu obg-sub', role: 'menu', tabindex: '-1' })
      node.append(...sections.map((s) => menuItem(s.name, () => move(keys, s.id), { current: keys.every((k) => s.bots.includes(k)) })), el('hr'), menuItem('新建分组并移入…', () => create(keys)))
      const r = from.getBoundingClientRect()
      const above = bar.contains(from)
      showMenu(node, r.left, above ? bar.getBoundingClientRect().top - 6 : r.bottom + 4, { from, above })
    }

    /** 打开当前分组的操作菜单 */
    function openActions() {
      closeMenu()
      const at = config.groups.findIndex((g) => g.id === current)
      if (at < 0) return
      const id = current
      const node = el('div', { class: 'obg-menu', role: 'menu', tabindex: '-1' })
      node.append(menuItem('上移分组', () => commit(moveGroup(config, id, -1)), { disabled: at === 0 }), menuItem('下移分组', () => commit(moveGroup(config, id, 1)), { disabled: at === config.groups.length - 1 }), el('hr'), el('button', { type: 'button', role: 'menuitem', class: 'obg-danger', text: '删除分组', onclick: (e) => confirmDelete(e.currentTarget, id, closeMenu) }))
      const r = actions.getBoundingClientRect()
      showMenu(node, r.left, r.bottom + 4, { from: actions })
    }

    /** 画出左侧分组列表 */
    function renderGroups() {
      const nav = (id, name, image, count) => el('button', { class: 'obg-nav', type: 'button', 'data-k': `nav-${id}`, 'data-group': id, 'aria-current': String(!query && current === id), onclick: () => select(id) }, icon('', ...ICONS[image]), el('span', { class: 'obg-name', text: name }), el('span', { class: 'obg-num', text: String(count) }))
      groups.replaceChildren(nav('all', '全部 Bot', 'all', all().length), el('div', { class: 'obg-rule' }), ...sections.map((s) => nav(s.id, s.name, s.id === UNGROUPED ? 'inbox' : 'group', s.bots.length)))
    }

    /** 画出右侧标题，普通分组的名称可直接编辑 */
    function renderTitle() {
      const group = query ? null : config.groups.find((g) => g.id === current)
      actions.hidden = !group
      if (!group) return title.replaceChildren(query ? '搜索结果' : current === 'all' ? '全部 Bot' : '未分组')
      // 名称正在编辑时不重画，避免打断输入
      const old = title.querySelector('input')
      if (old && old === document.activeElement && old.dataset.group === group.id) return
      const input = el('input', { maxlength: '40', 'aria-label': '分组名称', title: '点击修改名称', 'data-group': group.id, onchange: () => commit(renameGroup(config, group.id, input.value)) })
      input.value = group.name
      input.addEventListener('blur', () => (input.value = config.groups.find((g) => g.id === group.id)?.name ?? ''))
      input.addEventListener('keydown', (e) => e.key === 'Enter' && !e.isComposing && dialog.focus())
      title.replaceChildren(input)
    }

    /** 画出右侧 Bot 列表，搜索时显示全部分组中的匹配项 */
    function renderList() {
      const bots = all().filter((b) => (query ? botName(b.key).toLowerCase().includes(query) : current === 'all' || b.group === current))
      const mixed = !!query || current === 'all'
      list.replaceChildren(
        ...bots.map(({ key, group, groupName }) => {
          const name = botName(key)
          const checked = selected.has(key)
          const toggle = () => (selected.has(key) ? selected.delete(key) : selected.add(key), render())
          const check = el('button', { class: 'obg-check', type: 'button', role: 'checkbox', 'aria-checked': String(checked), 'aria-label': `选择 ${name}`, 'data-k': `check-${key}` }, icon('', ...ICONS.check))
          const pill = el('button', { class: `obg-pill${mixed ? '' : ' obg-quiet'}`, type: 'button', 'aria-label': `移动 ${name}`, 'data-k': `move-${key}`, onclick: (e) => (e.stopPropagation(), openMove(pill, [key])) }, el('span', { class: 'obg-name', text: mixed ? groupName : '移动到' }), icon('', ...ICONS.down))
          return el('div', { class: `obg-row${checked ? ' obg-on' : ''}`, 'data-bot': key, 'data-group-of': group, onclick: toggle }, check, botAvatar(key), el('span', { class: 'obg-info' }, el('span', { class: 'obg-name', text: name }), el('span', { class: 'obg-from', text: botSource(key) })), pill)
        })
      )
      if (bots.length) return
      const [head, hint] = !present().length ? ['没有读到 Bot', '请展开左侧 Bots 列表并清空搜索后再试'] : query ? ['没有找到 Bot', '换个名字试试'] : ['这个分组还没有 Bot', '从其他分组把 Bot 拖到左侧的分组名上']
      list.append(el('div', { class: 'obg-empty' }, el('b', { text: head }), el('span', { text: hint })))
    }

    /** 画出底部批量操作条，没有勾选时隐藏 */
    function renderBar() {
      bar.hidden = !selected.size
      if (bar.hidden) return bar.replaceChildren()
      const go = el('button', { class: 'obg-go', type: 'button', 'data-k': 'go', onclick: () => openMove(go, all().map((b) => b.key).filter((k) => selected.has(k))) }, '移动到', icon('', ...ICONS.up))
      bar.replaceChildren(`已选 ${selected.size} 个`, go, el('button', { class: 'obg-cancel', type: 'button', 'data-k': 'cancel', text: '取消', onclick: () => (selected.clear(), render()) }))
    }

    /** 按当前状态重画弹窗，并保留焦点与滚动位置 */
    function render() {
      const here = new Set(present())
      for (const k of selected) if (!here.has(k)) selected.delete(k)
      if (current !== 'all' && !sections.some((s) => s.id === current)) current = config.groups.some((g) => g.id === current) ? current : UNGROUPED
      const focus = document.activeElement?.dataset?.k
      const top = list.scrollTop
      renderGroups()
      renderTitle()
      renderList()
      renderBar()
      list.scrollTop = top
      if (focus) [...dialog.querySelectorAll('[data-k]')].find((n) => n.dataset.k === focus)?.focus()
      if (!dialog.contains(document.activeElement) && !menu) dialog.focus()
      signature = describe()
    }

    /** 概括弹窗依赖的侧边栏内容，用于判断是否需要重画 */
    const describe = () => JSON.stringify(all().map((b) => [b.key, b.group, botName(b.key), botSource(b.key)]))

    const node = el('div', { class: 'obg-mask' }, dialog)
    document.body.append(node)
    manager = { node, dialog, render, move, selected, sync: () => describe() !== signature && !drag && render() }
    render()
    dialog.focus()
  }

  /** 处理 ESC、弹窗内 Tab 循环、菜单方向键和切换 Bot 快捷键（Win: Ctrl+↑/↓，Mac: Option+↑/↓ 或 Ctrl+↑/↓） */
  function onKeydown(e) {
    const stop = () => (e.preventDefault(), e.stopImmediatePropagation())
    if (e.key === 'Escape') {
      if (drag) return stop(), endDrag()
      if (sub) return stop(), closeSub()
      if (menu) return stop(), closeMenu()
      if (manager && !e.isComposing) {
        stop()
        const input = document.activeElement
        // 正在改名时先放弃修改，再按一次才关闭弹窗
        if (!input?.closest?.('.obg-title')) return closeManager()
        input.value = config.groups.find((g) => g.id === input.dataset.group)?.name ?? ''
        manager.dialog.focus()
      }
      return
    }
    const step = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    if (menu) {
      if (!step) return
      stop()
      const items = [...menu.node.querySelectorAll('button:not(:disabled)')]
      const at = items.indexOf(document.activeElement)
      items[at < 0 ? (step > 0 ? 0 : items.length - 1) : (at + step + items.length) % items.length].focus()
      return
    }
    if (manager) {
      if (e.key !== 'Tab') return
      const items = [...manager.dialog.querySelectorAll('button:not(:disabled), input')].filter((n) => n.offsetParent)
      const edge = e.shiftKey ? items[0] : items.at(-1)
      if (document.activeElement === edge || (e.shiftKey && document.activeElement === manager.dialog)) {
        stop()
        ;(e.shiftKey ? items.at(-1) : items[0]).focus()
      }
      return
    }
    const switchBot = ((e.ctrlKey && !e.altKey) || (isMac && e.altKey && !e.ctrlKey)) && !e.shiftKey && !e.metaKey
    if (!step || !view || !switchBot) return
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), .xterm, .monaco-editor')) return
    stop()
    const key = neighbor(sections, activeKey(), step)
    const card = key && view.rows.get(key)?.querySelector('[data-worktree-card-surface]')
    if (!card) return
    card.click()
    card.scrollIntoView({ block: 'nearest' })
  }

  /** 按下 Bot 行时准备拖拽；事件照常传给 Orca，保证它已打开的菜单能正常关闭 */
  function onPointerdown(e) {
    // Orca 会把菜单外的按下视为关闭菜单，分组列表内的按下不能传给它，也不能抢走菜单的焦点
    if (sub?.node.contains(e.target)) return e.stopImmediatePropagation()
    if (menu && !menu.node.contains(e.target)) closeMenu()
    const hasModifier = e.ctrlKey || e.metaKey || e.shiftKey || e.altKey
    if (manager) {
      const row = e.button === 0 && !hasModifier && e.target instanceof Element && !e.target.closest('button') ? e.target.closest('.obg-row') : null
      if (!row || !manager.dialog.contains(row)) return
      const key = row.dataset.bot
      drag = { manager: true, keys: manager.selected.has(key) ? sections.flatMap((s) => s.bots).filter((k) => manager.selected.has(k)) : [key], row, x: e.clientX, y: e.clientY, moving: false, drop: null, line: null }
      return
    }
    if (!view || e.button !== 0 || hasModifier || !(e.target instanceof Element) || !view.holder.contains(e.target)) return
    const card = e.target.closest('[data-worktree-card-surface]')
    const row = card?.closest('[data-index]')
    if (!row || e.target.closest('button, a, input, textarea, [contenteditable="true"]')) return
    const key = [...view.rows].find(([, r]) => r === row)?.[0]
    if (!key) return
    drag = { key, row, x: e.clientX, y: e.clientY, moving: false, drop: null, line: null }
  }

  /** 计算指针所在的放置位置：标题表示放到组末尾，行的上下半区表示插到前后 */
  function findDrop(y) {
    for (const s of sections) {
      const head = heads.get(s.id)
      const hr = head?.getBoundingClientRect()
      if (hr && y >= hr.top && y < hr.bottom) return { group: s.id, before: null, head }
      if (s.collapsed) continue
      for (const [i, key] of s.bots.entries()) {
        const r = view.rows.get(key)?.getBoundingClientRect()
        if (!r || y < r.top || y >= r.bottom) continue
        const upper = y < r.top + r.height / 2
        return { group: s.id, before: upper ? key : (s.bots[i + 1] ?? null), lineY: upper ? r.top : r.bottom }
      }
    }
    return null
  }

  /** 拦截移动事件使 Orca 自带的排序不启动，超过 5px 后开始拖拽并显示放置位置 */
  function onPointermove(e) {
    if (!drag || !view) return
    e.stopImmediatePropagation()
    if (drag.manager) return moveInManager(e)
    if (!drag.moving) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
      drag.moving = true
      drag.row.classList.add('obg-dragging')
      drag.line = el('div', { class: 'obg-line', hidden: true })
      document.body.append(drag.line)
    }
    e.preventDefault()
    const box = view.slot.getBoundingClientRect()
    if (e.clientY < box.top + 20) view.slot.scrollTop -= 10
    if (e.clientY > box.bottom - 20) view.slot.scrollTop += 10
    const inside = e.clientX >= box.left && e.clientX <= box.right
    drag.drop = inside ? findDrop(e.clientY) : null
    for (const h of heads.values()) h.classList.toggle('obg-drop', h === drag.drop?.head)
    drag.line.hidden = drag.drop?.lineY === undefined
    Object.assign(drag.line.style, { left: `${box.left + 8}px`, width: `${Math.max(0, box.width - 16)}px`, top: `${(drag.drop?.lineY ?? 0) - 1}px` })
  }

  /** 在管理弹窗内拖动 Bot：显示跟随指针的提示，并标出指针下的分组 */
  function moveInManager(e) {
    if (!drag.moving) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return
      drag.moving = true
      drag.row.classList.add('obg-dragging')
      drag.line = el('div', { class: 'obg-ghost', text: drag.keys.length > 1 ? `移动 ${drag.keys.length} 个 Bot` : botName(drag.keys[0]) })
      document.body.append(drag.line)
    }
    e.preventDefault()
    Object.assign(drag.line.style, { left: `${e.clientX + 12}px`, top: `${e.clientY + 8}px` })
    const nav = document.elementFromPoint(e.clientX, e.clientY)?.closest('.obg-nav[data-group]')
    drag.drop = nav && nav.dataset.group !== 'all' ? nav.dataset.group : null
    for (const n of manager.dialog.querySelectorAll('.obg-nav')) n.classList.toggle('obg-drop', !!drag.drop && n === nav)
  }

  /** 清理拖拽状态 */
  function endDrag() {
    drag?.row.classList.remove('obg-dragging')
    drag?.line?.remove()
    for (const n of document.querySelectorAll('.obg-drop')) n.classList.remove('obg-drop')
    drag = null
  }

  /** 松开指针时保存新位置，并拦截随后产生的点击，避免误打开 Bot */
  function onPointerup() {
    if (!drag) return
    const { moving, key, keys, drop } = drag
    const inManager = drag.manager
    endDrag()
    if (!moving) return
    const block = (ev) => (ev.preventDefault(), ev.stopImmediatePropagation())
    window.addEventListener('click', block, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', block, { capture: true }), 0)
    if (inManager) return void (drop && manager?.move(keys, drop))
    if (drop && view) commit(moveBot(config, [...view.rows.keys()], key, drop.group, drop.before))
  }

  /** 移除全部界面与监听，恢复 Orca 原样 */
  function dispose() {
    abort.abort()
    observer.disconnect()
    finder.disconnect()
    cancelAnimationFrame(frame)
    endDrag()
    closeSub()
    closeMenu()
    closeManager()
    clearView()
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== sheet)
    delete window.__orcaBotGroupsWin
    log('已停用')
  }

  on(window, 'keydown', onKeydown)
  on(window, 'pointerdown', onPointerdown)
  on(window, 'contextmenu', onContextmenu)
  // Orca 的菜单打开时会拦截外部的焦点切换和滚轮，分组列表内的事件不传给它
  for (const type of ['mousedown', 'wheel', 'touchmove']) {
    on(window, type, (e) => {
      if (!sub?.node.contains(e.target)) return
      if (type === 'mousedown') e.preventDefault()
      e.stopImmediatePropagation()
    })
  }
  on(window, 'pointermove', onPointermove)
  on(window, 'pointerup', onPointerup)
  on(window, 'pointercancel', endDrag)
  // 拖拽期间屏蔽文字选择和浏览器原生拖放，否则拖拽会被中断
  for (const type of ['selectstart', 'dragstart']) on(window, type, (e) => drag && e.preventDefault())
  on(document, 'input', schedule)
  on(window, 'storage', (e) => {
    if (e.key !== STORE_KEY) return
    config = load()
    apply()
    manager?.render()
  })
  finder.observe(document.body, { childList: true, subtree: true })
  window.__orcaBotGroupsWin = { dispose, openManager, getConfig: () => config }
  watchList()
  apply()
  log(view ? `已启用，共 ${view.rows.size} 个 Bot` : '已加载，等待 Bots 列表出现')
  return { active: !!view }
}
