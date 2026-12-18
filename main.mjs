// 插件工作进程：启动时注入分组界面，并响应命令面板；状态栏只在出错时显示
import { findMainPid, mainExpression, rendererSource, runInMain } from './src/inject.mjs'

const BACKUP_KEY = 'config'
const READ_CONFIG = 'window.__orcaBotGroupsWin?.getConfig() ?? null'

/** 插件入口，注册命令并安装分组界面 */
export default function activate(orca) {
  let pid = null
  // 调试端口同一时间只能服务一次操作，所有操作依次执行
  let queue = Promise.resolve()

  /** 更新状态栏：平时隐藏，传入 problem 时显示异常提示；更新失败只记日志 */
  const status = (problem = null) =>
    orca.host
      .call('statusBar.update', problem ? { id: 'groups', visible: true, tone: 'warning', tooltip: `${problem}，点击重试` } : { id: 'groups', visible: false })
      .catch((e) => orca.log(`状态栏更新失败：${e.message}`))

  /** 在主进程执行一次操作，首次使用时定位主进程 */
  const inMain = async (options) => {
    pid ??= await findMainPid()
    return runInMain(pid, mainExpression(options))
  }

  /** 把操作排入队列，失败时写日志并在状态栏提示 */
  const enqueue = (name, task) => {
    queue = queue.then(async () => {
      try {
        await task()
        orca.log(`${name}完成`)
      } catch (e) {
        orca.log(`${name}失败：${e.message}`)
        await status(`${name}失败：${e.message}`)
      }
    })
    return queue
  }

  /** 把页面中的分组配置备份到插件存储，没有配置时保留旧备份 */
  const backup = async (config) => {
    if (config && !config.error) await orca.host.call('storage.set', { key: BACKUP_KEY, value: config })
  }

  /** 安装或重新安装分组界面，并可在安装后执行一段页面代码 */
  const install = async () => {
    const { value: saved } = await orca.host.call('storage.get', { key: BACKUP_KEY })
    const source = await rendererSource({ backup: saved ?? null })
    const { results, value } = await inMain({ source, call: READ_CONFIG })
    const failed = results.find((r) => r?.error)
    if (failed) throw new Error(failed.error)
    await backup(value)
    await status()
  }

  orca.commands.register('reload', () => enqueue('重新加载', install))
  orca.commands.register('restore', () =>
    enqueue('还原侧边栏', async () => {
      const { value } = await inMain({ call: READ_CONFIG })
      await backup(value)
      await inMain({ remove: true })
      await status()
    })
  )
  orca.commands.register('manage', () =>
    enqueue('打开分组管理', async () => {
      const open = 'window.__orcaBotGroupsWin ? (window.__orcaBotGroupsWin.openManager(), window.__orcaBotGroupsWin.getConfig()) : null'
      let { value } = await inMain({ call: open })
      if (!value) {
        await install()
        value = (await inMain({ call: open })).value
      }
      if (value?.error) throw new Error(value.error === 'no-window' ? '请先打开 Orca 主窗口' : value.error)
      await backup(value)
    })
  )

  if (process.platform !== 'win32' && process.platform !== 'darwin') {
    orca.log('当前系统暂不支持，未启用分组')
    status()
    return
  }
  // 状态栏条目只用于让 Orca 启动时自动运行本插件，平时不显示
  status()
  enqueue('加载分组', install)
}
