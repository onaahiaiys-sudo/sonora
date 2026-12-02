const { contextBridge, ipcRenderer } = require('electron')
const inv = (c, ...a) => ipcRenderer.invoke(c, ...a)

contextBridge.exposeInMainWorld('sonora', {
  yt: {
    status: () => inv('yt:status'),
    login: () => inv('yt:login'),
    logout: () => inv('yt:logout'),
    home: () => inv('yt:home'),
    library: () => inv('yt:library'),
    collection: (kind, id) => inv('yt:collection', kind, id),
    search: (q) => inv('yt:search', q),
    like: (videoId, on) => inv('yt:like', videoId, on),
    upNext: (videoId) => inv('yt:upnext', videoId),
    artist: (id) => inv('yt:artist', id),
    suggest: (q) => inv('yt:suggest', q),
    explore: () => inv('yt:explore'),
    ytCreate: (title, ids) => inv('yt:create', title, ids),
    ytAdd: (id, ids) => inv('yt:add', id, ids),
    ytRemove: (id, ids) => inv('yt:remove', id, ids),
    subscribe: (id, on) => inv('yt:subscribe', id, on),
  },
  lyrics: (q) => inv('lyrics:get', q),
  local: {
    pick: () => inv('local:pick'),
    pickFolder: () => inv('local:pickFolder'),
    register: (paths) => inv('local:register', paths),
  },
  app: {
    info: () => inv('app:info'),
    setAutostart: (on) => inv('app:setAutostart', on),
    setCloseToTray: (on) => inv('app:setCloseToTray', on),
    openExternal: (url) => inv('app:openExternal', url),
    mini: (on) => inv('app:mini', on),
    checkUpdate: () => inv('app:checkUpdate'),
  },
  onMedia: (cb) => ipcRenderer.on('media', (_e, cmd) => cb(cmd)),
  store: {
    get: (k, d) => inv('store:get', k, d),
    set: (k, v) => inv('store:set', k, v),
  },
})
