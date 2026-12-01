import type { Shelf, Collection, Track, Lyrics } from './types'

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
  library: () => call<Collection[]>(s().yt.library()),
  collection: (kind: string, id: string) =>
    call<{ title: string; subtitle: string; cover: string; tracks: Track[] }>(s().yt.collection(kind, id)),
  search: (q: string) => call<{ tracks: Track[]; collections: Collection[] }>(s().yt.search(q)),
  like: (videoId: string, on: boolean) => call<void>(s().yt.like(videoId, on)),
  upNext: (videoId: string) => call<Track[]>(s().yt.upNext(videoId)),
  lyrics: (q: { title: string; artist: string; album?: string; duration?: number; videoId: string }) =>
    call<Lyrics>(s().lyrics(q)),
}

export const storage = {
  get: <T,>(k: string, d: T): Promise<T> => s().store.get(k, d),
  set: (k: string, v: unknown) => s().store.set(k, v),
}
