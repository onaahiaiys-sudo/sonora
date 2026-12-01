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
  },
  lyrics: (q) => inv('lyrics:get', q),
  store: {
    get: (k, d) => inv('store:get', k, d),
    set: (k, v) => inv('store:set', k, v),
  },
})
