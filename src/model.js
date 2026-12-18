// 分组数据的纯逻辑，渲染脚本与单元测试共用，不依赖页面

export const UNGROUPED = 'ungrouped'

/** 返回一份空配置 */
export function emptyConfig() {
  return { version: 1, groups: [], ungrouped: { collapsed: false, bots: [] } }
}

/** 校验并修复读到的配置：去掉无效分组，同一个 Bot 只保留第一次出现的位置 */
export function normalize(raw) {
  const out = emptyConfig()
  if (!raw || typeof raw !== 'object') return out
  const seen = new Set()
  const ids = new Set([UNGROUPED])
  const pick = (list) =>
    (Array.isArray(list) ? list : []).filter((k) => typeof k === 'string' && !seen.has(k) && seen.add(k))
  for (const g of Array.isArray(raw.groups) ? raw.groups : []) {
    if (!g || typeof g.id !== 'string' || ids.has(g.id)) continue
    ids.add(g.id)
    out.groups.push({ id: g.id, name: cleanName(g.name) || '未命名', collapsed: g.collapsed === true, bots: pick(g.bots) })
  }
  out.ungrouped = { collapsed: raw.ungrouped?.collapsed === true, bots: pick(raw.ungrouped?.bots) }
  return out
}

/** 整理分组名：合并空白并限制为 40 个字符 */
export function cleanName(name) {
  return typeof name === 'string' ? [...name.replace(/\s+/g, ' ').trim()].slice(0, 40).join('') : ''
}

/** 按当前存在的 Bot 计算显示顺序，未记录的 Bot 按原顺序排在「未分组」末尾 */
export function layout(config, present) {
  const here = new Set(present)
  const used = new Set()
  const take = (list) => list.filter((k) => here.has(k) && !used.has(k) && used.add(k))
  const sections = config.groups.map((g) => ({ id: g.id, name: g.name, collapsed: g.collapsed, bots: take(g.bots) }))
  const rest = take(config.ungrouped.bots)
  for (const k of present) if (!used.has(k)) rest.push(k)
  sections.push({ id: UNGROUPED, name: '未分组', collapsed: config.ungrouped.collapsed, bots: rest })
  return sections
}

/** 取得分组或「未分组」的存储对象 */
function bucket(config, id) {
  return id === UNGROUPED ? config.ungrouped : config.groups.find((g) => g.id === id)
}

/** 把 Bot 移到指定分组中 beforeKey 之前，beforeKey 为空或不在该组时放到末尾 */
export function moveBot(config, present, key, groupId, beforeKey = null) {
  const next = structuredClone(config)
  const target = bucket(next, groupId)
  if (!target || key === beforeKey) return next
  // 先固定「未分组」里尚未记录的 Bot，避免移动后顺序跳动
  const known = new Set([...next.groups.flatMap((g) => g.bots), ...next.ungrouped.bots])
  for (const k of present) if (!known.has(k)) next.ungrouped.bots.push(k)
  for (const b of [...next.groups, next.ungrouped]) b.bots = b.bots.filter((k) => k !== key)
  const at = beforeKey === null ? -1 : target.bots.indexOf(beforeKey)
  if (at < 0) target.bots.push(key)
  else target.bots.splice(at, 0, key)
  return next
}

/** 把多个 Bot 按当前顺序依次移到指定分组末尾 */
export function moveBots(config, present, keys, groupId) {
  return keys.reduce((next, key) => moveBot(next, present, key, groupId), config)
}

/** 新建分组，插在 afterId 之后；afterId 不是普通分组时放到所有分组末尾 */
export function addGroup(config, id, name, afterId = null) {
  const next = structuredClone(config)
  const at = next.groups.findIndex((g) => g.id === afterId)
  next.groups.splice(at < 0 ? next.groups.length : at + 1, 0, { id, name: cleanName(name) || '新分组', collapsed: false, bots: [] })
  return next
}

/** 重命名分组，名称为空时保持不变 */
export function renameGroup(config, id, name) {
  const next = structuredClone(config)
  const g = next.groups.find((x) => x.id === id)
  if (g && cleanName(name)) g.name = cleanName(name)
  return next
}

/** 删除分组，其中的 Bot 回到「未分组」 */
export function removeGroup(config, id) {
  const next = structuredClone(config)
  const at = next.groups.findIndex((g) => g.id === id)
  if (at >= 0) next.ungrouped.bots.push(...next.groups.splice(at, 1)[0].bots)
  return next
}

/** 上移（-1）或下移（1）分组，到达边界时保持不变 */
export function moveGroup(config, id, step) {
  const next = structuredClone(config)
  const at = next.groups.findIndex((g) => g.id === id)
  const to = at + step
  if (at >= 0 && to >= 0 && to < next.groups.length) next.groups.splice(to, 0, next.groups.splice(at, 1)[0])
  return next
}

/** 设置折叠状态，id 为空时作用于全部分组 */
export function setCollapsed(config, id, collapsed) {
  const next = structuredClone(config)
  for (const g of id === null ? [...next.groups, next.ungrouped] : [bucket(next, id)]) if (g) g.collapsed = collapsed
  return next
}

/** 按分组后的顺序找上一个或下一个可见 Bot，当前 Bot 被折叠时从它所在的位置继续找 */
export function neighbor(sections, activeKey, step) {
  const all = sections.flatMap((s) => s.bots.map((key) => ({ key, visible: !s.collapsed })))
  const at = all.findIndex((x) => x.key === activeKey)
  let i = at < 0 ? (step > 0 ? 0 : all.length - 1) : at + step
  for (; i >= 0 && i < all.length; i += step) if (all[i].visible) return all[i].key
  return null
}

/** 判断指针是否位于从锚点通向子菜单面向边的梯形安全走廊内 */
export function inCorridor(point, anchor, box, side) {
  if (!point || !anchor || !box) return false
  const pad = 8
  const back = 6
  const right = side !== 'left'
  const x0 = right ? anchor.x - back : anchor.x + back
  const x1 = right ? box.left : box.right
  if (right ? point.x < x0 : point.x > x0) return false
  if (right ? point.x >= x1 : point.x <= x1) return point.y >= box.top - pad && point.y <= box.bottom + pad
  const t = right ? (point.x - x0) / (x1 - x0) : (x0 - point.x) / (x0 - x1)
  const top = anchor.y - back + t * (box.top - pad - (anchor.y - back))
  const bot = anchor.y + back + t * (box.bottom + pad - (anchor.y + back))
  return point.y >= top && point.y <= bot
}
