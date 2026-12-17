// 模拟 Orca 主进程：遇到未捕获异常立即退出，用于检验注入代码不会影响宿主
const { app, BrowserWindow } = require('electron')
const path = require('node:path')
app.setPath('userData', process.env.OBG_USER_DATA)
process.on('uncaughtException', (e) => { console.error('UNCAUGHT', e); app.exit(70) })
process.on('unhandledRejection', (e) => { console.error('UNHANDLED', e); app.exit(71) })
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 900, height: 640, show: false, webPreferences: { backgroundThrottling: false } })
  win.loadFile(path.join(__dirname, 'out/renderer/index.html'))
  win.webContents.once('did-finish-load', () => console.log(`READY ${process.pid}`))
})
