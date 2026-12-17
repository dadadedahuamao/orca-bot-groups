import { UNGROUPED, addGroup, emptyConfig, layout, moveBot, moveBots, moveGroup, neighbor, normalize, removeGroup, renameGroup, setCollapsed } from './model.js'

// 在 Orca 窗口内运行的分组界面
// 只增加自己的节点、标记属性和样式，不移动也不删除 Orca 的节点

const STORE_KEY = 'orcaBotGroupsWin.v1'
// Orca 为 Bots 列表定义的细滚动条样式，滚动改到外层后由外层沿用
const SCROLLBAR = 'bot-sidebar-scrollbar'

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
.obg-mask { position: fixed; inset: 0; z-index: 2147482000; display: flex; align-items: center; justify-content: center; background: rgb(0 0 0 / .35); -webkit-app-region: no-drag; }
.obg-dialog { display: flex; flex-direction: column; width: min(720px, calc(100vw - 48px)); max-height: min(560px, calc(100vh - 48px)); border: 1px solid var(--border); border-radius: 12px; background: var(--popover); color: var(--popover-foreground); box-shadow: 0 16px 48px rgb(0 0 0 / .24); font-size: 13px; outline: none; }
.obg-dialog header { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; border-bottom: 1px solid var(--border); font-size: 14px; font-weight: 600; }
.obg-cols { display: grid; grid-template-columns: 1fr 1fr; min-height: 220px; overflow: hidden; }
.obg-col { display: flex; flex-direction: column; gap: 6px; min-width: 0; padding: 12px 16px; overflow-y: auto; }
.obg-col + .obg-col { border-left: 1px solid var(--border); }
.obg-col h3 { margin: 0 0 2px; font-size: 12px; font-weight: 600; color: var(--muted-foreground); }
.obg-item { display: flex; align-items: center; gap: 4px; min-height: 30px; }
.obg-item > .obg-name { flex: 1; }
.obg-item select { width: 46%; height: 26px; border: 1px solid var(--border); border-radius: 5px; background: var(--background); color: var(--foreground); font: inherit; }
.obg-button { align-self: flex-start; height: 28px; padding: 0 10px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); color: var(--foreground); font: inherit; cursor: pointer; }
.obg-button:hover { background: var(--accent); }
.obg-hint { color: var(--muted-foreground); font-size: 12px; }
`

/** 启动分组界面；重复调用时先清理旧实例，返回当前状态 */
export function startBotGroups({ backup = null } = {}) {
  window.__orcaBotGroupsWin?.dispose()

  const abort = new AbortController()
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
    if (sub && !sub.host.isConnected) closeSub()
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

  /** 关闭分组菜单 */
  function closeMenu() {
    menu?.node.remove()
    heads.get(menu?.id)?.classList.remove('obg-menu-open')
    menu = null
  }

  /** 在指定位置打开分组菜单，并限制在窗口内 */
  function openMenu(id, x, y) {
    closeMenu()
    const at = config.groups.findIndex((g) => g.id === id)
    const real = at >= 0
    const item = (text, run, disabled = false) => el('button', { type: 'button', role: 'menuitem', text, disabled, onclick: () => (closeMenu(), run()) })
    const node = el('div', { class: 'obg-menu', role: 'menu', tabindex: '-1' })
    if (real) node.append(item('重命名分组', () => startRename(id)))
    node.append(item('新建分组', () => createGroup(id)))
    if (real) node.append(item('上移分组', () => commit(moveGroup(config, id, -1)), at === 0), item('下移分组', () => commit(moveGroup(config, id, 1)), at === config.groups.length - 1))
    node.append(el('hr'), item('全部折叠', () => commit(setCollapsed(config, null, true))), item('全部展开', () => commit(setCollapsed(config, null, false))), item('管理分组与 Bot…', openManager))
    if (real) node.append(el('hr'), el('button', { type: 'button', role: 'menuitem', class: 'obg-danger', text: '删除分组', onclick: (e) => confirmDelete(e.currentTarget, id, closeMenu) }))
    document.body.append(node)
    const r = node.getBoundingClientRect()
    node.style.left = `${Math.max(8, Math.min(x, innerWidth - r.width - 8))}px`
    node.style.top = `${Math.max(8, Math.min(y, innerHeight - r.height - 8))}px`
    heads.get(id)?.classList.add('obg-menu-open')
    menu = { node, id }
    node.focus()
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

  /** 在 Orca 的 Bot 右键菜单中加入「移动到分组」，放在最后一组操作之前 */
  function extendHostMenu() {
    if (performance.now() > target.until) return void (target = null)
    const host = [...document.querySelectorAll('[data-slot="context-menu-content"][data-state="open"]')].at(-1)
    if (!host || host.querySelector('.obg-move')) return
    const { keys } = target
    target = null
    const sample = host.querySelector('[role="menuitem"]')
    const item = el('div', { class: `${sample?.className ?? ''} obg-move`, role: 'menuitem', 'aria-haspopup': 'menu' }, icon('size-4 shrink-0 text-muted-foreground', 'M2 9V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2', 'M2 13h10', 'm9 16 3-3-3-3'), el('span', { text: keys.length > 1 ? `移动 ${keys.length} 个到分组` : '移动到分组' }), icon('size-4 shrink-0 text-muted-foreground', 'm9 18 6-6-6-6'))
    item.addEventListener('pointerenter', () => openSub(host, item, keys))
    item.addEventListener('click', (e) => (e.stopPropagation(), openSub(host, item, keys)))
    // 指针移到菜单的其他项时收起分组列表
    host.addEventListener('pointerover', (e) => !item.contains(e.target) && closeSub())
    const line = [...host.querySelectorAll('[role="separator"]')].at(-1)
    if (line) line.before(line.cloneNode(), item)
    else host.append(item)
  }

  /** 收起分组列表 */
  function closeSub() {
    sub?.node.remove()
    sub?.item.classList.remove('obg-open')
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
    document.body.append(node)
    const a = item.getBoundingClientRect()
    const r = node.getBoundingClientRect()
    node.style.left = `${a.right + r.width + 8 <= innerWidth ? a.right + 4 : Math.max(8, a.left - r.width - 4)}px`
    node.style.top = `${Math.max(8, Math.min(a.top - 4, innerHeight - r.height - 8))}px`
    item.classList.add('obg-open')
    sub = { node, item, host }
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

  /** 打开管理弹窗：左侧编辑分组，右侧选择每个 Bot 所属分组 */
  function openManager() {
    closeMenu()
    if (manager) return manager.dialog.focus()
    const left = el('div', { class: 'obg-col' })
    const right = el('div', { class: 'obg-col' })
    const dialog = el(
      'div',
      { class: 'obg-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': '管理分组与 Bot', tabindex: '-1' },
      el('header', {}, '管理分组与 Bot', el('button', { class: 'obg-icon', type: 'button', 'aria-label': '关闭', text: '✕', onclick: closeManager })),
      el('div', { class: 'obg-cols' }, left, right)
    )
    /** 按当前配置重画弹窗内容 */
    const render = () => {
      left.replaceChildren(
        el('h3', { text: '分组' }),
        ...config.groups.map((g, i) =>
          el(
            'div',
            { class: 'obg-item' },
            (() => {
              const input = el('input', { class: 'obg-input', maxlength: '40', 'aria-label': '分组名称', onchange: () => commit(renameGroup(config, g.id, input.value)) })
              input.value = g.name
              return input
            })(),
            el('button', { class: 'obg-icon', type: 'button', 'aria-label': '上移', text: '↑', disabled: i === 0, onclick: () => commit(moveGroup(config, g.id, -1)) }),
            el('button', { class: 'obg-icon', type: 'button', 'aria-label': '下移', text: '↓', disabled: i === config.groups.length - 1, onclick: () => commit(moveGroup(config, g.id, 1)) }),
            el('button', { class: 'obg-icon', type: 'button', 'aria-label': '删除', text: '✕', onclick: (e) => confirmDelete(e.currentTarget, g.id) })
          )
        ),
        el('button', { class: 'obg-button', type: 'button', text: '新建分组', onclick: () => commit(addGroup(config, newId(), '新分组')) })
      )
      const bots = sections.flatMap((s) => s.bots.map((key) => ({ key, group: s.id })))
      right.replaceChildren(
        el('h3', { text: 'Bot 所属分组' }),
        ...bots.map(({ key, group }) => {
          const select = el('select', { 'aria-label': `${botName(key)} 所属分组`, onchange: () => commit(moveBot(config, [...(view?.rows.keys() ?? [])], key, select.value)) }, ...sections.map((s) => el('option', { value: s.id, text: s.name })))
          select.value = group
          return el('div', { class: 'obg-item' }, el('span', { class: 'obg-name', text: botName(key) }), select)
        })
      )
      if (!bots.length) right.append(el('span', { class: 'obg-hint', text: '没有读到 Bot。请展开左侧 Bots 列表并清空搜索后再试' }))
      if (!dialog.contains(document.activeElement)) dialog.focus()
    }
    const node = el('div', { class: 'obg-mask' }, dialog)
    document.body.append(node)
    manager = { node, dialog, render }
    render()
    dialog.focus()
  }

  /** 处理 ESC、弹窗内 Tab 循环、菜单方向键和 Ctrl+↑/↓ 切换 Bot */
  function onKeydown(e) {
    const stop = () => (e.preventDefault(), e.stopImmediatePropagation())
    if (e.key === 'Escape') {
      if (drag) return stop(), endDrag()
      if (sub) return stop(), closeSub()
      if (menu) return stop(), closeMenu()
      if (manager && !e.isComposing) return stop(), closeManager()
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
      const items = [...manager.dialog.querySelectorAll('button:not(:disabled), input, select')]
      const edge = e.shiftKey ? items[0] : items.at(-1)
      if (document.activeElement === edge || (e.shiftKey && document.activeElement === manager.dialog)) {
        stop()
        ;(e.shiftKey ? items.at(-1) : items[0]).focus()
      }
      return
    }
    if (!step || !view || !e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return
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
    if (!view || e.button !== 0 || !(e.target instanceof Element) || !view.holder.contains(e.target)) return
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

  /** 清理拖拽状态 */
  function endDrag() {
    drag?.row.classList.remove('obg-dragging')
    drag?.line?.remove()
    for (const h of heads.values()) h.classList.remove('obg-drop')
    drag = null
  }

  /** 松开指针时保存新位置，并拦截随后产生的点击，避免误打开 Bot */
  function onPointerup() {
    if (!drag) return
    const { moving, key, drop } = drag
    endDrag()
    if (!moving) return
    const block = (ev) => (ev.preventDefault(), ev.stopImmediatePropagation())
    window.addEventListener('click', block, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', block, { capture: true }), 0)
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
