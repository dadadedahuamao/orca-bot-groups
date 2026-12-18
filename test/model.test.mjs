import test from 'node:test'
import assert from 'node:assert/strict'
import { UNGROUPED, addGroup, emptyConfig, inCorridor, layout, moveBot, moveBots, moveGroup, neighbor, normalize, removeGroup, renameGroup, setCollapsed } from '../src/model.js'
import { mainExpression, parsePs, pickMainPid, rendererSource } from '../src/inject.mjs'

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

test('解析 macOS ps 输出并定位主进程，排除 Helper、daemon 与孤儿工作进程', () => {
  const listOut = [
    '    1     0 /sbin/launchd',
    '  500     1 /Users/alice/My Apps/Orca.app/Contents/MacOS/Orca',
    '  501   500 /Users/alice/My Apps/Orca.app/Contents/Frameworks/Orca Helper (Renderer).app/Contents/MacOS/Orca Helper (Renderer)',
    '  502   500 /Users/alice/My Apps/Orca.app/Contents/MacOS/orca-provider-exec',
    '  503   500 /Users/alice/My Apps/Orca.app/Contents/MacOS/Orca',
    '  600     1 /Applications/Orca.app/Contents/MacOS/Orca',
    '  601     1 /Applications/Orca.app/Contents/MacOS/Orca',
    '  602     1 /Applications/Orca.app/Contents/MacOS/Orca'
  ].join('\n')
  const cmdOut = [
    '    1 /sbin/launchd',
    '  500 /Users/alice/My Apps/Orca.app/Contents/MacOS/Orca',
    '  503 /Users/alice/My Apps/Orca.app/Contents/MacOS/Orca --max-semi-space-size=4 /Users/alice/My Apps/Orca.app/Contents/Resources/app.asar.unpacked/out/main/plugin-host-entry.js',
    '  600 /Applications/Orca.app/Contents/MacOS/Orca /Applications/Orca.app/Contents/Resources/app.asar.unpacked/out/main/daemon-entry.js',
    '  601 /Applications/Orca.app/Contents/MacOS/Orca --max-semi-space-size=4 /Applications/Orca.app/Contents/Resources/app.asar.unpacked/out/main/plugin-host-entry.js',
    '  602 /Applications/Orca.app/Contents/MacOS/Orca --orca-internal-child'
  ].join('\n')
  const processes = parsePs(listOut, cmdOut)
  assert.equal(processes.find((p) => p.pid === 500)?.name, 'Orca')
  assert.equal(processes.find((p) => p.pid === 501)?.name, 'Orca Helper (Renderer)')
  assert.equal(pickMainPid(processes, 503), 500)
  assert.equal(pickMainPid(processes, 501), 500)
  assert.equal(pickMainPid(processes, 502), 500)
  assert.equal(pickMainPid(processes, 600), null)
  assert.equal(pickMainPid(processes, 601), null)
  assert.equal(pickMainPid(processes, 602), null)
})

test('子菜单安全走廊同时支持向右、向左展开与边界情形', () => {
  const rightBox = { left: 300, right: 470, top: 180, bottom: 320 }
  const rightAnchor = { x: 240, y: 200 }
  // 水平向右、斜向右上方与斜向右下方均在安全走廊内
  assert.equal(inCorridor({ x: 270, y: 200 }, rightAnchor, rightBox, 'right'), true)
  assert.equal(inCorridor({ x: 270, y: 255 }, rightAnchor, rightBox, 'right'), true)
  assert.equal(inCorridor({ x: 270, y: 188 }, rightAnchor, rightBox, 'right'), true)
  // 垂直偏离或向左反方向撤回不在安全走廊内
  assert.equal(inCorridor({ x: 242, y: 150 }, rightAnchor, rightBox, 'right'), false)
  assert.equal(inCorridor({ x: 242, y: 260 }, rightAnchor, rightBox, 'right'), false)
  assert.equal(inCorridor({ x: 220, y: 200 }, rightAnchor, rightBox, 'right'), false)

  // 左侧展开镜像判定
  const leftBox = { left: 100, right: 270, top: 180, bottom: 320 }
  const leftAnchor = { x: 330, y: 200 }
  assert.equal(inCorridor({ x: 300, y: 200 }, leftAnchor, leftBox, 'left'), true)
  assert.equal(inCorridor({ x: 300, y: 255 }, leftAnchor, leftBox, 'left'), true)
  assert.equal(inCorridor({ x: 350, y: 200 }, leftAnchor, leftBox, 'left'), false)
  assert.equal(inCorridor({ x: 328, y: 150 }, leftAnchor, leftBox, 'left'), false)

  // 极端窄屏重叠时不出现异常，参数缺失返回 false
  assert.equal(inCorridor({ x: 295, y: 220 }, { x: 305, y: 200 }, rightBox, 'right'), false)
  assert.equal(inCorridor({ x: 305, y: 220 }, { x: 305, y: 200 }, rightBox, 'right'), true)
  assert.equal(inCorridor({ x: 270, y: 200 }, null, rightBox, 'right'), false)
})

test('注入代码语法正确', async () => {
  const source = await rendererSource({ backup: emptyConfig() })
  new Function(source)
  new Function(`return ${mainExpression({ source, call: '1' })}`)
  new Function(`return ${mainExpression({ remove: true })}`)
})
