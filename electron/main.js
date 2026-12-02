const { app, BrowserWindow, ipcMain, session, shell, Tray, Menu, nativeImage, dialog } = require('electron')
const path = require('path')
const { startServer } = require('./server')
const store = require('./store')
const yt = require('./ytmusic')
const lyrics = require('./lyrics')
const local = require('./local')

const REPO = 'onaahiaiys-sudo/sonora' // usado só para avisar de versões novas

// Aceleração de hardware: ajuste do app (vale após reiniciar)
if (store.get('hwAccel', true) === false) app.disableHardwareAcceleration()

// Remove "Electron" do user agent: o login do Google e o player do YouTube se dão melhor
app.userAgentFallback = app.userAgentFallback
  .replace(/\s*Electron\/\S+/i, '')
  .replace(/\s*sonora-music\/\S+/i, '')

// Só uma janela do app por vez (e ela volta da bandeja se abrir de novo)
if (!app.requestSingleInstanceLock()) app.quit()

let win = null
let tray = null
let quitting = false
let normalBounds = null
const icon = nativeImage.createFromPath(path.join(__dirname, 'icon.png'))

function showWin() { if (!win) return; if (win.isMinimized()) win.restore(); win.show(); win.focus() }
const media = (cmd) => win && win.webContents.send('media', cmd)

async function createWindow() {
  let url
  if (process.env.SONORA_DEV) url = 'http://127.0.0.1:5173'
  else {
    const port = await startServer(path.join(__dirname, '..', 'dist'))
    url = `http://localhost:${port}`
  }
  win = new BrowserWindow({
    width: 1320, height: 840, minWidth: 980, minHeight: 620, icon,
    backgroundColor: '#0c0c10', title: 'Sonora Music', autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required',
      backgroundThrottling: false, // crossfade precisa continuar com a janela minimizada
    },
  })
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' } })
  win.on('close', (e) => {
    if (!quitting && store.get('closeToTray', false)) { e.preventDefault(); win.hide() }
  })
  win.loadURL(url)

  tray = new Tray(icon.resize({ width: 16, height: 16 }))
  tray.setToolTip('Sonora Music')
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir Sonora', click: showWin },
    { type: 'separator' },
    { label: 'Tocar / pausar', click: () => media('play') },
    { label: 'Próxima', click: () => media('next') },
    { label: 'Anterior', click: () => media('prev') },
    { type: 'separator' },
    { label: 'Sair', click: () => { quitting = true; app.quit() } },
  ]))
  tray.on('click', () => (win.isVisible() ? win.hide() : showWin()))
}

function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try { return { ok: true, data: await fn(...args) } }
    catch (err) { console.error('[' + channel + ']', err); return { ok: false, error: String((err && err.message) || err) } }
  })
}

function openLogin() {
  return new Promise((resolve) => {
    const w = new BrowserWindow({
      width: 520, height: 740, parent: win, modal: true, autoHideMenuBar: true,
      title: 'Entrar no YouTube Music',
    })
    let done = false
    const check = async (u) => {
      if (done) return
      try { if (new URL(u).hostname !== 'music.youtube.com') return } catch { return }
      const cookies = await session.defaultSession.cookies.get({ url: 'https://music.youtube.com' })
      if (!cookies.some((c) => c.name === 'SAPISID' || c.name === '__Secure-3PAPISID')) return
      done = true
      store.setSecret('yt_cookie', cookies.map((c) => `${c.name}=${c.value}`).join('; '))
      w.close()
      resolve(true)
    }
    w.webContents.on('did-navigate', (_e, u) => check(u))
    w.webContents.on('did-navigate-in-page', (_e, u) => check(u))
    w.on('closed', () => { if (!done) resolve(false) })
    w.loadURL('https://accounts.google.com/ServiceLogin?service=youtube&continue=' +
      encodeURIComponent('https://music.youtube.com/'))
  })
}

// ---------- YouTube Music ----------
handle('yt:status', async () => ({ connected: !!store.getSecret('yt_cookie') }))
handle('yt:login', async () => {
  const ok = await openLogin()
  if (ok) yt.reset()
  return { connected: ok }
})
handle('yt:logout', async () => {
  store.setSecret('yt_cookie', null)
  yt.reset()
  await session.defaultSession.clearStorageData({ storages: ['cookies'] })
  return { connected: false }
})
handle('yt:home', () => yt.home())
handle('yt:library', () => yt.library())
handle('yt:collection', (kind, id) => yt.collection(kind, id))
handle('yt:search', (q) => yt.search(q))
handle('yt:upnext', (id) => yt.upNext(id))
handle('yt:like', (id, on) => yt.like(id, on))
handle('yt:artist', (id) => yt.artist(id))
handle('yt:suggest', (q) => yt.suggest(q))
handle('yt:explore', () => yt.explore())
handle('yt:create', (title, ids) => yt.ytCreate(title, ids))
handle('yt:add', (id, ids) => yt.ytAdd(id, ids))
handle('yt:remove', (id, ids) => yt.ytRemove(id, ids))
handle('yt:subscribe', (id, on) => yt.subscribe(id, on))
handle('lyrics:get', (q) => lyrics.get(q, yt))

// ---------- arquivos locais ----------
handle('local:pick', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openFile', 'multiSelections'], filters: [{ name: 'Áudio', extensions: local.AUDIO_EXT }] })
  return r.canceled ? [] : local.build(r.filePaths)
})
handle('local:pickFolder', async () => {
  const r = await dialog.showOpenDialog(win, { properties: ['openDirectory'] })
  return r.canceled ? [] : local.build(await local.scan(r.filePaths[0]))
})
handle('local:register', async (paths) => { local.register(Array.isArray(paths) ? paths : []); return true })

// ---------- app ----------
const cmpVer = (a, b) => {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number)
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0) }
  return 0
}
const exePath = () => process.env.PORTABLE_EXECUTABLE_FILE || process.execPath

handle('app:info', async () => ({
  version: app.getVersion(),
  autostart: app.getLoginItemSettings().openAtLogin,
  closeToTray: store.get('closeToTray', false),
}))
handle('app:setAutostart', async (on) => { app.setLoginItemSettings({ openAtLogin: !!on, path: exePath() }); return !!on })
handle('app:setCloseToTray', async (on) => { store.set('closeToTray', !!on); return !!on })
handle('app:openExternal', async (url) => { if (/^https:\/\//.test(String(url))) await shell.openExternal(url) })
handle('app:mini', async (on) => {
  if (!win) return
  if (on) {
    normalBounds = win.getBounds()
    win.setMinimumSize(340, 150); win.setSize(400, 190); win.setAlwaysOnTop(true)
  } else {
    win.setAlwaysOnTop(false); win.setMinimumSize(980, 620)
    if (normalBounds) win.setBounds(normalBounds)
  }
})
handle('app:checkUpdate', async () => {
  const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { 'User-Agent': 'SonoraMusic', Accept: 'application/vnd.github+json' },
  })
  if (!r.ok) throw new Error('Não foi possível verificar atualizações (' + r.status + ')')
  const j = await r.json()
  const latest = String(j.tag_name || '').replace(/^v/, '')
  const asset = (j.assets || []).find((a) => /\.exe$/i.test(a.name))
  return {
    current: app.getVersion(), latest,
    newer: cmpVer(latest, app.getVersion()) > 0,
    url: (asset && asset.browser_download_url) || j.html_url,
  }
})

ipcMain.handle('store:get', (_e, k, d) => store.get(k, d))
ipcMain.handle('store:set', (_e, k, v) => { store.set(k, v) })

app.on('second-instance', showWin)
app.on('before-quit', () => { quitting = true })
app.whenReady().then(() => { local.start(); createWindow() })
app.on('window-all-closed', () => { if (quitting || !store.get('closeToTray', false)) app.quit() })
