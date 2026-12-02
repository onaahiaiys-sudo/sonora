import type { Shelf, Collection, Track, Lyrics, ArtistData, SearchResult, UpdateInfo } from './types'

declare global { interface Window { sonora: any } }

async function call<T>(p: Promise<{ ok: boolean; data?: T; error?: string }>): Promise<T> {
  const r = await p
  if (!r.ok) throw new Error(r.error || 'Erro desconhecido')
  return r.data as T
}

const s = () => window.sonora

export const api = {
  status: () => call<{ connected: boolean }>(s().yt.status()),
  login: () => call<{ connected: boolean }>(s().yt.login()),
  logout: () => call<{ connected: boolean }>(s().yt.logout()),
  home: () => call<Shelf[]>(s().yt.home()),
  explore: () => call<Shelf[]>(s().yt.explore()),
  library: () => call<Collection[]>(s().yt.library()),
  collection: (kind: string, id: string) =>
    call<{ title: string; subtitle: string; cover: string; tracks: Track[] }>(s().yt.collection(kind, id)),
  artist: (id: string) => call<ArtistData>(s().yt.artist(id)),
  search: (q: string) => call<SearchResult>(s().yt.search(q)),
  suggest: (q: string) => call<string[]>(s().yt.suggest(q)),
  like: (videoId: string, on: boolean) => call<void>(s().yt.like(videoId, on)),
  upNext: (videoId: string) => call<Track[]>(s().yt.upNext(videoId)),
  subscribe: (channelId: string, on: boolean) => call<void>(s().yt.subscribe(channelId, on)),
  ytCreate: (title: string, ids: string[]) => call<string>(s().yt.ytCreate(title, ids)),
  ytAdd: (id: string, ids: string[]) => call<void>(s().yt.ytAdd(id, ids)),
  ytRemove: (id: string, ids: string[]) => call<void>(s().yt.ytRemove(id, ids)),
  lyrics: (q: { title: string; artist: string; album?: string; duration?: number; videoId: string }) =>
    call<Lyrics>(s().lyrics(q)),
  localPick: () => call<Track[]>(s().local.pick()),
  localPickFolder: () => call<Track[]>(s().local.pickFolder()),
  localRegister: (paths: string[]) => call<boolean>(s().local.register(paths)),
  appInfo: () => call<{ version: string; autostart: boolean; closeToTray: boolean }>(s().app.info()),
  setAutostart: (on: boolean) => call<boolean>(s().app.setAutostart(on)),
  setCloseToTray: (on: boolean) => call<boolean>(s().app.setCloseToTray(on)),
  openExternal: (url: string) => call<void>(s().app.openExternal(url)),
  mini: (on: boolean) => call<void>(s().app.mini(on)),
  checkUpdate: () => call<UpdateInfo>(s().app.checkUpdate()),
}

export const storage = {
  get: <T,>(k: string, d: T): Promise<T> => s().store.get(k, d),
  set: (k: string, v: unknown) => s().store.set(k, v),
}
