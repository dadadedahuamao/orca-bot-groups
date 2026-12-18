import test from 'node:test'
import assert from 'node:assert/strict'
import activate from '../main.mjs'

test('找不到 Orca 主进程时写日志并提示，不抛出异常', { skip: process.platform !== 'win32' && process.platform !== 'darwin', timeout: 40000 }, async () => {
  const logs = []
  const updates = []
  const commands = new Map()
  let done
  const finished = new Promise((r) => (done = r))
  // 测试进程的父进程链中可能有正在运行的 Orca，这里改为不存在的父进程，避免触碰它
  Object.defineProperty(process, 'ppid', { value: -1, configurable: true })
  activate({
    log: (m) => logs.push(m),
    commands: { register: (id, fn) => commands.set(id, fn) },
    host: {
      call: async (method, params) => {
        if (method === 'storage.get') return { value: null }
        if (method === 'statusBar.update' && updates.push(params) && params.visible) done()
        return {}
      }
    }
  })
  await finished
  assert.deepEqual([...commands.keys()].sort(), ['manage', 'reload', 'restore'])
  assert.match(logs[0], /加载分组失败：未找到 Orca 主进程/)
  assert.deepEqual(updates[0], { id: 'groups', visible: false })
  assert.equal(updates.at(-1).tone, 'warning')
})
