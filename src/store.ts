import { create } from 'zustand'
import { engine } from './player/engine'
import { api, storage } from './api'
import type { Page, Track, Playlist, Collection, Stats, UpdateInfo, Eq } from './types'
import { DEFAULT_EQ } from './eq'

type Repeat = 'off' | 'all' | 'one'

export const ACCENTS: Record<string, string> = {
  Violeta: '#a78bfa', Azul: '#60a5fa', Verde: '#4ade80', Rosa: '#f472b6', Laranja: '#fb923c', Vermelho: '#f87171',
}
export const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2]

interface State {
  page: Page
  connected: boolean
  queue: Track[]
  index: number
  loaded: boolean
  playing: boolean
  position: number
  duration: number
  volume: number
  prevVolume: number
  crossfade: number
  rate: number
  shuffle: boolean
  repeat: Repeat
  videoMode: boolean
  queueOpen: boolean
  nowOpen: boolean
  liked: Track[]
  history: Track[]
  playlists: Playlist[]
  accent: string
  explicit: boolean
  autoplay: boolean
  compact: boolean
  openNowOnPlay: boolean
  notify: boolean
  gapless: boolean
  lastCrossfade: number
  eq: Eq
  localLibrary: Track[]
  followed: Collection[]
  savedAlbums: Collection[]
  stats: Stats
  lyricsSize: number
  mini: boolean
  toast: string
  ctx: { x: number; y: number; track: Track } | null
  update: UpdateInfo | null
  sleepAt: number | null
  sleepEnd: boolean
  error: string
  fetching: boolean

  boot(): Promise<void>
  setPage(p: Page): void
  setConnected(c: boolean): void
  playQueue(tracks: Track[], start?: number): void
  playIndex(i: number): void
  advance(auto: boolean, ended?: boolean): boolean
  next(): void
  prev(): void
  togglePlay(): void
  seek(s: number): void
  setVolume(v: number): void
  toggleMute(): void
  setCrossfade(s: number): void
  setRate(r: number): void
  setAccent(hex: string): void
  setPref(k: 'explicit' | 'autoplay' | 'compact' | 'openNowOnPlay' | 'notify' | 'gapless', v: boolean): void
  toggleCrossfade(): void
  setSleep(m: number | 'end' | null): void
  toggleShuffle(): void
  cycleRepeat(): void
  setVideoMode(v: boolean): void
  toggleQueue(): void
  setNowOpen(v: boolean): void
  enqueue(t: Track, where: 'next' | 'end'): void
  removeAt(i: number): void
  moveQueue(from: number, to: number): void
  clearUpcoming(): void
  toggleLike(t: Track): void
  mergeLiked(tracks: Track[]): void
  isLiked(t: Track): boolean
  createPlaylist(name: string, tracks?: Track[]): string
  deletePlaylist(id: string): void
  renamePlaylist(id: string, name: string): void
  addToPlaylist(id: string, t: Track): void
  removeFromPlaylist(id: string, videoId: string): void
  saveQueueAsPlaylist(): string | null
  reorderPlaylist(id: string, from: number, to: number): void
  setPlaylistMeta(id: string, patch: Partial<Pick<Playlist, 'name' | 'description'>>): void
  syncPlaylistToYt(id: string): Promise<void>
  toggleFollow(a: Collection, channelId?: string): void
  toggleSaveAlbum(c: Collection): void
  startRadio(t: Track): void
  showToast(m: string): void
  setCtx(c: State['ctx']): void
  setLyricsSize(n: number): void
  setEq(patch: Partial<Eq>): void
  importLocal(kind: 'files' | 'folder'): Promise<void>
  removeLocal(id: string): void
  setMini(v: boolean): void
  setUpdate(u: UpdateInfo | null): void
}

const shuffled = <T,>(a: T[]) => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}
const uid = () => Math.random().toString(36).slice(2, 9)
const applyAccent = (hex: string) => document.documentElement.style.setProperty('--color-accent', hex)

let toastTimer: any = null
let sleepTimer: any = null
let fadeTimer: any = null
let lastSaveBucket = -1

export const useStore = create<State>((set, get) => {
  // Crossfade efetivo: sem crossfade, "sem pausas" usa uma transição curtinha para esconder a lacuna
  const effFade = () => { const { crossfade, gapless } = get(); return crossfade > 0 ? crossfade : gapless ? 0.6 : 0 }
  const saveSettings = () => {
    const { volume, crossfade, shuffle, repeat, videoMode, rate, accent, explicit, autoplay, compact, openNowOnPlay, notify, gapless, lyricsSize, eq } = get()
    storage.set('settings', { volume, crossfade, shuffle, repeat, videoMode, rate, accent, lyricsSize, eq, explicit, autoplay, compact, openNowOnPlay, notify, gapless })
  }
  const saveSession = () => {
    const { queue, index, position } = get()
    storage.set('session', { queue: queue.slice(0, 300), index, position })
  }
  const savePlaylists = (playlists: Playlist[]) => { set({ playlists }); storage.set('playlists', playlists) }
  const showToast = (m: string) => {
    set({ toast: m })
    clearTimeout(toastTimer)
    toastTimer = setTimeout(() => set({ toast: '' }), 3200)
  }
  const recordPlay = (t: Track) => {
    const st = get().stats
    const tracks = { ...st.tracks }
    tracks[t.videoId] = { t, n: (tracks[t.videoId]?.n || 0) + 1 }
    const keys = Object.keys(tracks)
    if (keys.length > 800) keys.sort((a, b) => tracks[a].n - tracks[b].n).slice(0, 200).forEach((k) => delete tracks[k])
    const artists = { ...st.artists }
    const a = (t.artist || '').split(',')[0].trim()
    if (a) artists[a] = (artists[a] || 0) + 1
    const stats = { plays: st.plays + 1, seconds: st.seconds + (t.duration || 0), tracks, artists }
    set({ stats }); storage.set('stats', stats)
  }

  // Mantém sempre alguns itens "a seguir": quando a fila acaba, o YouTube Music sugere mais (rádio)
  const ensureUpcoming = async () => {
    const { queue, index, fetching, repeat, autoplay } = get()
    if (!autoplay || fetching || repeat === 'all' || queue[queue.length - 1]?.provider === 'local' || queue.length - index - 1 >= 3) return
    const last = queue[queue.length - 1]
    if (!last) return
    set({ fetching: true })
    try {
      const more = await api.upNext(last.videoId)
      const have = new Set(get().queue.map((t) => t.videoId))
      const add = more.filter((t) => !have.has(t.videoId))
      if (add.length) set({ queue: [...get().queue, ...add] })
    } catch (e) { console.warn('rádio falhou', e) }
    finally { set({ fetching: false }) }
  }

  const start = (i: number, fade: boolean, startAt = 0) => {
    const t = get().queue[i]
    if (!t) return
    set({ index: i, loaded: true, position: startAt, duration: t.duration, error: '' })
    engine.play(t, fade, startAt)
    const history = [t, ...get().history.filter((h) => h.videoId !== t.videoId)].slice(0, 100)
    set({ history })
    storage.set('history', history)
    recordPlay(t)
    if (get().notify && 'Notification' in window) {
      try { new Notification(t.title, { body: t.artist, icon: t.cover || undefined, silent: true }) } catch {}
    }
    ensureUpcoming()
  }

  engine.ev = {
    onTick: (position, duration) => {
      set({ position, duration: duration || get().duration })
      const b = Math.floor(position / 10)
      if (b !== lastSaveBucket) { lastSaveBucket = b; saveSession() }
    },
    onPlaying: (playing) => set({ playing }),
    onEnded: () => { if (!get().advance(false, true)) set({ playing: false }) },
    onNearEnd: () => get().advance(true),
    onError: (code) => {
      const msg = code === 101 || code === 150 || code === 153
        ? 'Este vídeo não permite reprodução fora do YouTube. Pulando…'
        : 'Não foi possível tocar esta faixa. Pulando…'
      set({ error: msg })
      setTimeout(() => { if (!get().advance(false)) set({ playing: false }) }, 1200)
    },
  }

  return {
    page: { name: 'home' },
    connected: false,
    queue: [], index: -1, loaded: false, playing: false, position: 0, duration: 0,
    volume: 80, prevVolume: 80, crossfade: 6, rate: 1, shuffle: false, repeat: 'off', videoMode: false,
    queueOpen: false, nowOpen: false, liked: [], history: [], playlists: [],
    accent: ACCENTS.Violeta, explicit: true, autoplay: true, compact: false, openNowOnPlay: false, notify: false, gapless: true, lastCrossfade: 6,
    eq: DEFAULT_EQ, localLibrary: [], followed: [], savedAlbums: [], stats: { plays: 0, seconds: 0, tracks: {}, artists: {} },
    lyricsSize: 26, mini: false, toast: '', ctx: null, update: null, sleepAt: null, sleepEnd: false, error: '', fetching: false,

    async boot() {
      const s = await storage.get<any>('settings', {})
      const liked = await storage.get<Track[]>('liked', [])
      const history = await storage.get<Track[]>('history', [])
      const playlists = await storage.get<Playlist[]>('playlists', [])
      const sess = await storage.get<any>('session', null)
      const followed = await storage.get<Collection[]>('followed', [])
      const savedAlbums = await storage.get<Collection[]>('savedAlbums', [])
      const stats = await storage.get<Stats>('stats', { plays: 0, seconds: 0, tracks: {}, artists: {} })
      const localLibrary = await storage.get<Track[]>('localLibrary', [])
      const eq: Eq = { ...DEFAULT_EQ, ...(s.eq || {}) }
      // reabre o acesso aos arquivos locais usados (fila, playlists, curtidas…)
      const paths = new Set<string>()
      ;[...localLibrary, ...(sess?.queue || []), ...liked, ...history, ...playlists.flatMap((p) => p.tracks)].forEach((t: Track) => { if (t?.path) paths.add(t.path) })
      if (paths.size) await api.localRegister([...paths]).catch(() => {})
      engine.setEq(eq)
      const volume = s.volume ?? 80, crossfade = s.crossfade ?? 6, rate = s.rate ?? 1, accent = s.accent ?? ACCENTS.Violeta
      engine.setMaster(volume); engine.setRate(rate); applyAccent(accent)
      set({ volume, prevVolume: volume || 80, crossfade, lastCrossfade: crossfade || 6, rate, accent, eq, localLibrary, followed, savedAlbums, stats, lyricsSize: s.lyricsSize ?? 26, explicit: s.explicit ?? true, autoplay: s.autoplay ?? true, compact: !!s.compact, openNowOnPlay: !!s.openNowOnPlay, notify: !!s.notify, gapless: s.gapless ?? true, shuffle: !!s.shuffle, repeat: s.repeat ?? 'off', videoMode: !!s.videoMode, liked, history, playlists })
      engine.setCrossfade(effFade())
      // Retoma de onde parou (sem tocar sozinho)
      if (sess?.queue?.length && sess.index >= 0) {
        const t = sess.queue[sess.index]
        set({ queue: sess.queue, index: sess.index, position: sess.position || 0, duration: t?.duration || 0, loaded: false })
      }
      try { set({ connected: (await api.status()).connected }) } catch {}
    },

    setPage: (page) => set({ page, nowOpen: false }),
    setConnected: (connected) => set({ connected }),

    playQueue(tracks, startAt = 0) {
      if (!tracks.length) return
      let q = tracks
      let idx = startAt
      if (get().shuffle) {
        const first = tracks[startAt]
        q = [first, ...shuffled(tracks.filter((_, i) => i !== startAt))]
        idx = 0
      }
      set({ queue: q })
      const ok = q.findIndex((t, k) => k >= idx && (get().explicit || !t.explicit))
      if (ok < 0) return set({ error: 'Todas as faixas são explícitas e o conteúdo explícito está desativado.' })
      start(ok, false)
      if (get().openNowOnPlay) set({ nowOpen: true })
    },
    playIndex: (i) => start(i, false),

    advance(auto, ended = false) {
      const { queue, index, repeat, sleepEnd, explicit } = get()
      if (sleepEnd) {
        if (auto) return false // deixa a faixa terminar; o app para quando ela acabar
        set({ sleepEnd: false }); engine.stop(); set({ playing: false })
        return false
      }
      let n = index + 1
      if (repeat === 'one' && (auto || ended)) n = index
      else if (n >= queue.length) {
        if (repeat === 'all' && queue.length) n = 0
        else return false
      }
      while (n < queue.length && !explicit && queue[n].explicit) n++
      if (n >= queue.length) return false
      if (auto && n !== index && queue[n].provider === 'local') return false // arquivo local entra quando a faixa acabar
      start(n, auto && effFade() > 0)
      return true
    },
    next() { if (!get().advance(false)) { engine.stop(); set({ playing: false }) } },
    prev() {
      const { position, index, loaded } = get()
      if (!loaded) return start(Math.max(0, index - 1), false)
      if (position > 3 || index <= 0) return engine.seek(0)
      start(index - 1, false)
    },
    togglePlay() {
      const { index, playing, loaded, position } = get()
      if (index < 0) return
      if (!loaded) return start(index, false, position)
      if (playing) { engine.pause(); set({ playing: false }); saveSession() }
      else { engine.resume(); set({ playing: true }) }
    },
    seek(s) {
      if (!get().loaded) return set({ position: s })
      engine.seek(s); set({ position: s })
    },
    setVolume(v) { engine.setMaster(v); set({ volume: v, prevVolume: v > 0 ? v : get().prevVolume }); saveSettings() },
    toggleMute() { get().setVolume(get().volume > 0 ? 0 : get().prevVolume || 80) },
    setCrossfade(s) { set({ crossfade: s, lastCrossfade: s > 0 ? s : get().lastCrossfade }); engine.setCrossfade(effFade()); saveSettings() },
    toggleCrossfade() { get().setCrossfade(get().crossfade > 0 ? 0 : get().lastCrossfade || 6) },
    setPref(k, v) { set({ [k]: v } as any); if (k === 'gapless') engine.setCrossfade(effFade()); saveSettings() },
    setRate(r) { engine.setRate(r); set({ rate: r }); saveSettings() },
    setAccent(hex) { applyAccent(hex); set({ accent: hex }); saveSettings() },

    setSleep(m) {
      clearTimeout(sleepTimer); clearInterval(fadeTimer)
      engine.setMaster(get().volume)
      if (m === null) return set({ sleepAt: null, sleepEnd: false })
      if (m === 'end') return set({ sleepEnd: true, sleepAt: null })
      set({ sleepAt: Date.now() + m * 60000, sleepEnd: false })
      sleepTimer = setTimeout(() => {
        const v = get().volume
        let step = 0
        fadeTimer = setInterval(() => {
          step++
          engine.setMaster(Math.round(v * (1 - step / 40)))
          if (step >= 40) {
            clearInterval(fadeTimer)
            engine.pause(); set({ playing: false, sleepAt: null })
            engine.setMaster(v)
          }
        }, 200)
      }, m * 60000)
    },

    toggleShuffle() {
      const { shuffle, queue, index } = get()
      if (!shuffle && index >= 0) set({ queue: [...queue.slice(0, index + 1), ...shuffled(queue.slice(index + 1))] })
      set({ shuffle: !shuffle }); saveSettings()
    },
    cycleRepeat() {
      const r = get().repeat
      set({ repeat: r === 'off' ? 'all' : r === 'all' ? 'one' : 'off' }); saveSettings()
    },
    setVideoMode(videoMode) { set({ videoMode }); saveSettings() },
    toggleQueue: () => set({ queueOpen: !get().queueOpen }),
    setNowOpen: (nowOpen) => set({ nowOpen }),

    enqueue(t, where) {
      const { queue, index } = get()
      if (index < 0) return get().playQueue([t])
      const q = [...queue]
      q.splice(where === 'next' ? index + 1 : q.length, 0, t)
      set({ queue: q })
    },
    removeAt(i) {
      const { queue, index } = get()
      if (i === index) return
      set({ queue: queue.filter((_, k) => k !== i), index: i < index ? index - 1 : index })
    },
    moveQueue(from, to) {
      const { queue, index } = get()
      if (from === to || from === index) return
      const q = [...queue]
      const [m] = q.splice(from, 1)
      q.splice(to, 0, m)
      let idx = index
      if (from < index && to >= index) idx--
      else if (from > index && to <= index) idx++
      set({ queue: q, index: idx })
    },
    clearUpcoming() { const { queue, index } = get(); set({ queue: queue.slice(0, index + 1) }) },

    toggleLike(t) {
      const was = get().isLiked(t)
      const liked = was ? get().liked.filter((x) => x.videoId !== t.videoId) : [t, ...get().liked]
      set({ liked }); storage.set('liked', liked)
      if (get().connected && t.provider !== 'local') api.like(t.videoId, !was).catch((e) => console.warn('curtir no YT falhou', e))
    },
    mergeLiked(tracks) {
      const have = new Set(get().liked.map((x) => x.videoId))
      const add = tracks.filter((t) => !have.has(t.videoId))
      if (!add.length) return
      const liked = [...get().liked, ...add]
      set({ liked }); storage.set('liked', liked)
    },
    isLiked: (t) => get().liked.some((x) => x.videoId === t.videoId),

    createPlaylist(name, tracks = []) {
      const p: Playlist = { id: uid(), name: name.trim() || 'Nova playlist', tracks }
      savePlaylists([...get().playlists, p])
      showToast('Playlist “' + p.name + '” criada')
      return p.id
    },
    deletePlaylist: (id) => savePlaylists(get().playlists.filter((p) => p.id !== id)),
    renamePlaylist: (id, name) => savePlaylists(get().playlists.map((p) => (p.id === id ? { ...p, name: name.trim() || p.name } : p))),
    addToPlaylist(id, t) {
      const p = get().playlists.find((x) => x.id === id)
      if (!p || p.tracks.some((x) => x.videoId === t.videoId)) return
      savePlaylists(get().playlists.map((x) => (x.id === id ? { ...x, tracks: [...x.tracks, t] } : x)))
      showToast('Adicionada a “' + p.name + '”')
      if (p.ytId && get().connected && t.provider !== 'local') api.ytAdd(p.ytId, [t.videoId]).catch(() => showToast('Não foi possível atualizar no YouTube Music.'))
    },
    removeFromPlaylist(id, videoId) {
      const p = get().playlists.find((x) => x.id === id)
      savePlaylists(get().playlists.map((x) => (x.id === id ? { ...x, tracks: x.tracks.filter((t) => t.videoId !== videoId) } : x)))
      if (p?.ytId && get().connected && !videoId.startsWith('local:')) api.ytRemove(p.ytId, [videoId]).catch(() => showToast('Não foi possível atualizar no YouTube Music.'))
    },
    reorderPlaylist(id, from, to) {
      savePlaylists(get().playlists.map((p) => {
        if (p.id !== id || from === to) return p
        const t = [...p.tracks]
        const [m] = t.splice(from, 1)
        t.splice(to, 0, m)
        return { ...p, tracks: t }
      }))
    },
    setPlaylistMeta: (id, patch) => savePlaylists(get().playlists.map((p) => (p.id === id ? { ...p, ...patch, name: (patch.name ?? p.name).trim() || p.name } : p))),
    async syncPlaylistToYt(id) {
      const p = get().playlists.find((x) => x.id === id)
      if (!p) return
      if (!get().connected) return showToast('Conecte o YouTube Music em Ajustes primeiro.')
      try {
        showToast('Enviando para o YouTube Music…')
        const ytId = await api.ytCreate(p.name, p.tracks.filter((t) => t.provider !== 'local').map((t) => t.videoId))
        if (!ytId) throw new Error('o YouTube não devolveu o código da playlist')
        savePlaylists(get().playlists.map((x) => (x.id === id ? { ...x, ytId } : x)))
        showToast('Playlist criada no YouTube Music.')
      } catch (e: any) { showToast('Não foi possível criar no YouTube Music: ' + e.message) }
    },

    toggleFollow(a, channelId) {
      const has = get().followed.some((x) => x.id === a.id)
      const followed = has ? get().followed.filter((x) => x.id !== a.id) : [...get().followed, a]
      set({ followed }); storage.set('followed', followed)
      showToast(has ? 'Deixou de seguir ' + a.title : 'Seguindo ' + a.title)
      if (get().connected) api.subscribe(channelId || a.id, !has).catch((e) => console.warn('seguir no YT falhou', e))
    },
    toggleSaveAlbum(c) {
      const has = get().savedAlbums.some((x) => x.id === c.id)
      const savedAlbums = has ? get().savedAlbums.filter((x) => x.id !== c.id) : [...get().savedAlbums, c]
      set({ savedAlbums }); storage.set('savedAlbums', savedAlbums)
      showToast(has ? 'Removido da biblioteca' : 'Salvo na biblioteca')
    },
    startRadio(t) {
      if (t.provider === 'local') return showToast('A rádio só existe para músicas do YouTube Music.')
      showToast('Iniciando rádio…')
      api.upNext(t.videoId)
        .then((more) => get().playQueue([t, ...more.filter((x) => x.videoId !== t.videoId)], 0))
        .catch(() => showToast('Não foi possível iniciar a rádio.'))
    },
    showToast,
    setCtx: (ctx) => set({ ctx }),
    setLyricsSize(n) { set({ lyricsSize: n }); saveSettings() },
    setEq(patch) {
      const eq = { ...get().eq, ...patch }
      engine.setEq(eq); set({ eq }); saveSettings()
    },
    async importLocal(kind) {
      try {
        showToast('Lendo os arquivos…')
        const tracks = await (kind === 'files' ? api.localPick() : api.localPickFolder())
        if (!tracks.length) return set({ toast: '' })
        const have = new Set(get().localLibrary.map((t) => t.id))
        const add = tracks.filter((t) => !have.has(t.id))
        const localLibrary = [...get().localLibrary, ...add]
        set({ localLibrary }); storage.set('localLibrary', localLibrary)
        showToast(add.length ? `${add.length} música${add.length > 1 ? 's' : ''} adicionada${add.length > 1 ? 's' : ''}` : 'Essas músicas já estavam na lista')
      } catch (e: any) { showToast('Não foi possível ler os arquivos: ' + e.message) }
    },
    removeLocal(id) {
      const localLibrary = get().localLibrary.filter((t) => t.id !== id)
      set({ localLibrary }); storage.set('localLibrary', localLibrary)
    },
    setMini(v) { set({ mini: v, nowOpen: false }); api.mini(v).catch(() => {}) },
    setUpdate: (update) => set({ update }),
    saveQueueAsPlaylist() {
      const { queue } = get()
      if (!queue.length) return null
      const d = new Date()
      return get().createPlaylist(`Fila de ${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}`, queue)
    },
  }
})

// Guarda a fila quando ela muda (para retomar na próxima abertura)
let sessionTimer: any = null
useStore.subscribe((s, prev) => {
  if (s.queue !== prev.queue || s.index !== prev.index) {
    clearTimeout(sessionTimer)
    sessionTimer = setTimeout(() => {
      const { queue, index, position } = useStore.getState()
      storage.set('session', { queue: queue.slice(0, 300), index, position })
    }, 800)
  }
})
