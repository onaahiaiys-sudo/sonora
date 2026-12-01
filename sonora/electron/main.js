const { app, BrowserWindow, ipcMain, session, shell } = require('electron')
const path = require('path')
const { startServer } = require('./server')
const store = require('./store')
const yt = require('./ytmusic')
const lyrics = require('./lyrics')

// Aceleração de hardware: ajuste do app (vale após reiniciar)
if (store.get('hwAccel', true) === false) app.disableHardwareAcceleration()

// Remove "Electron" do user agent: o login do Google e o player do YouTube se dão melhor
app.userAgentFallback = app.userAgentFallback
  .replace(/\s*Electron\/\S+/i, '')
  .replace(/\s*sonora-music\/\S+/i, '')

let win = null

async function createWindow() {
  let url
  if (process.env.SONORA_DEV) url = 'http://127.0.0.1:5173'
  else {
    const port = await startServer(path.join(__dirname, '..', 'dist'))
    url = `http://localhost:${port}`
  }
  win = new BrowserWindow({
    width: 1320, height: 840, minWidth: 980, minHeight: 620,
    backgroundColor: '#0c0c10', title: 'Sonora Music', autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required',
      backgroundThrottling: false, // crossfade precisa continuar com a janela minimizada
    },
  })
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' } })
  win.loadURL(url)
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
handle('lyrics:get', (q) => lyrics.get(q, yt))

ipcMain.handle('store:get', (_e, k, d) => store.get(k, d))
ipcMain.handle('store:set', (_e, k, v) => { store.set(k, v) })

app.whenReady().then(createWindow)
app.on('window-all-closed', () => app.quit())
