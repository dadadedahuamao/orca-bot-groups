import test from 'node:test'
import assert from 'node:assert/strict'
import { UNGROUPED, addGroup, emptyConfig, layout, moveBot, moveBots, moveGroup, neighbor, normalize, removeGroup, renameGroup, setCollapsed } from '../src/model.js'
import { mainExpression, pickMainPid, rendererSource } from '../src/inject.mjs'

const bots = ['a', 'b', 'c', 'd']
/** 取各分组的 Bot 列表，便于断言 */
const order = (config, present = bots) => Object.fromEntries(layout(config, present).map((s) => [s.id, s.bots]))

test('没有分组时全部 Bot 按原顺序进入未分组', () => {
  assert.deepEqual(order(emptyConfig()), { [UNGROUPED]: bots })
})

test('移动 Bot 到分组末尾、指定位置和未分组', () => {
  let c = addGroup(emptyConfig(), 'g', '助理')
  c = moveBot(c, bots, 'c', 'g')
  c = moveBot(c, bots, 'a', 'g', 'c')
  assert.deepEqual(order(c), { g: ['a', 'c'], [UNGROUPED]: ['b', 'd'] })
  c = moveBot(c, bots, 'c', UNGROUPED, 'd')
  assert.deepEqual(order(c), { g: ['a'], [UNGROUPED]: ['b', 'c', 'd'] })
  assert.deepEqual(order(moveBot(c, bots, 'b', UNGROUPED, 'b')), order(c))
})

test('一次移动多个 Bot 时保持先后顺序', () => {
  const c = moveBots(addGroup(emptyConfig(), 'g', '助理'), bots, ['b', 'd'], 'g')
  assert.deepEqual(order(c), { g: ['b', 'd'], [UNGROUPED]: ['a', 'c'] })
})

test('暂时不存在的 Bot 保留归属，新 Bot 进入未分组', () => {
  const c = moveBot(addGroup(emptyConfig(), 'g', '助理'), bots, 'a', 'g')
  assert.deepEqual(order(c, ['b', 'x']), { g: [], [UNGROUPED]: ['b', 'x'] })
  assert.deepEqual(order(c).g, ['a'])
})

test('重命名、排序与删除分组', () => {
  let c = addGroup(addGroup(emptyConfig(), 'g1', '一'), 'g2', '二')
  c = addGroup(c, 'g3', '三', 'g1')
  assert.deepEqual(c.groups.map((g) => g.id), ['g1', 'g3', 'g2'])
  assert.equal(renameGroup(c, 'g1', '   ').groups[0].name, '一')
  assert.equal(renameGroup(c, 'g1', ' 内容  域 ').groups[0].name, '内容 域')
  assert.deepEqual(moveGroup(c, 'g2', -1).groups.map((g) => g.id), ['g1', 'g2', 'g3'])
  assert.deepEqual(moveGroup(c, 'g1', -1), c)
  assert.deepEqual(order(removeGroup(moveBot(c, bots, 'a', 'g1'), 'g1'))[UNGROUPED], ['b', 'c', 'd', 'a'])
})

test('损坏的配置能被修复', () => {
  assert.deepEqual(normalize('x'), emptyConfig())
  const c = normalize({ groups: [null, { id: 'g', name: '', bots: ['a', 'a', 1] }, { id: 'g' }, { id: UNGROUPED }], ungrouped: { bots: ['a', 'b'] } })
  assert.deepEqual(c.groups, [{ id: 'g', name: '未命名', collapsed: false, bots: ['a'] }])
  assert.deepEqual(c.ungrouped.bots, ['b'])
})

test('切换 Bot 时跳过折叠分组', () => {
  let c = addGroup(addGroup(emptyConfig(), 'g1', '一'), 'g2', '二')
  c = moveBot(moveBot(c, bots, 'a', 'g1'), bots, 'b', 'g2')
  c = setCollapsed(c, 'g2', true)
  const s = layout(c, bots)
  assert.equal(neighbor(s, 'a', 1), 'c')
  assert.equal(neighbor(s, 'b', -1), 'a')
  assert.equal(neighbor(s, 'd', 1), null)
  assert.equal(neighbor(s, null, 1), 'a')
})

test('沿父进程链定位主进程，忽略子进程与无关进程', () => {
  const list = [
    { pid: 1, ppid: 0, name: 'explorer.exe' },
    { pid: 10, ppid: 1, name: 'Orca.exe', commandLine: '"Orca.exe"' },
    { pid: 11, ppid: 10, name: 'Orca.exe', commandLine: 'Orca.exe plugin-host-entry.js' },
    { pid: 12, ppid: 10, name: 'Orca.exe', commandLine: 'Orca.exe --type=utility' },
    { pid: 13, ppid: 12, name: 'node.exe' }
  ]
  assert.equal(pickMainPid(list, 11), 10)
  assert.equal(pickMainPid(list, 13), 10)
  assert.equal(pickMainPid(list, 1), null)
  assert.equal(pickMainPid([{ pid: 5, ppid: 5, name: 'x.exe' }], 5), null)
})

test('注入代码语法正确', async () => {
  const source = await rendererSource({ backup: emptyConfig() })
  new Function(source)
  new Function(`return ${mainExpression({ source, call: '1' })}`)
  new Function(`return ${mainExpression({ remove: true })}`)
})
