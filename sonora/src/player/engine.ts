/**
 * Motor de reprodução.
 *  - YouTube Music: dois "decks" (dois players do YouTube) com crossfade por volume.
 *  - Arquivos locais: <audio> + Web Audio (equalizador de 10 bandas, mono, normalização, nível).
 */
import type { Track, Eq } from '../types'
import { EQ_FREQS, DEFAULT_EQ } from '../eq'

declare global { interface Window { YT: any; onYouTubeIframeAPIReady?: () => void } }

type Deck = { box: HTMLDivElement; player: any; gain: number; videoId: string | null }
const ST = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3 }
const LOCAL_PORT = 38212

export interface EngineEvents {
  onTick(pos: number, dur: number): void
  onPlaying(p: boolean): void
  onEnded(): void
  onNearEnd(): boolean
  onError(code: number): void
}

function loadApi(): Promise<void> {
  return new Promise((res) => {
    if (window.YT?.Player) return res()
    const prev = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => { prev?.(); res() }
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(s)
  })
}

class Engine {
  ev: EngineEvents | null = null
  master = 80
  crossfade = 6
  rate = 1
  eq: Eq = DEFAULT_EQ

  private decks: Deck[] = []
  private cur = 0
  private ready: Promise<void> | null = null
  private nearFired = false
  private pending: { ms: number; from: number; token: number } | null = null
  private ramp: { from: Deck; to: Deck } | null = null
  private rampTimer: any = null
  private token = 0

  // arquivos locais
  private local = false
  private audio: HTMLAudioElement | null = null
  private ac: AudioContext | null = null
  private g: { pre: GainNode; filters: BiquadFilterNode[]; comp: DynamicsCompressorNode; mono: GainNode; master: GainNode } | null = null

  constructor() { setInterval(() => this.tick(), 250) }

  init(host: HTMLElement) {
    if (this.ready) return this.ready
    this.ready = (async () => {
      await loadApi()
      this.decks = await Promise.all([0, 1].map((i) => this.makeDeck(host, i)))
    })()
    return this.ready
  }

  private makeDeck(host: HTMLElement, i: number): Promise<Deck> {
    return new Promise((resolve) => {
      const box = document.createElement('div')
      box.className = 'deck'
      const target = document.createElement('div')
      box.appendChild(target)
      host.appendChild(box)
      const deck: Deck = { box, player: null, gain: i === 0 ? 1 : 0, videoId: null }
      box.style.opacity = i === 0 ? '1' : '0'
      deck.player = new window.YT.Player(target, {
        width: '100%', height: '100%',
        playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3, origin: location.origin },
        events: {
          onReady: () => resolve(deck),
          onStateChange: (e: any) => this.onState(i, e.data),
          onError: (e: any) => { if (i === this.cur && !this.local) this.ev?.onError(e.data) },
        },
      })
    })
  }

  private onState(i: number, s: number) {
    if (this.local || i !== this.cur) return
    if (s === ST.PLAYING) {
      this.ev?.onPlaying(true)
      // Pede a maior qualidade. O YouTube tem a palavra final (a API desse método está descontinuada).
      try { this.decks[i].player.setPlaybackQuality('highres') } catch {}
      try { this.decks[i].player.setPlaybackRate(this.rate) } catch {}
      if (this.pending) this.startRamp()
    } else if (s === ST.PAUSED) this.ev?.onPlaying(false)
    else if (s === ST.ENDED) this.ev?.onEnded()
  }

  private setGain(d: Deck, g: number) {
    d.gain = g
    try { d.player.setVolume(Math.round(this.master * g)) } catch {}
    d.box.style.opacity = String(g)
  }

  private isPlaying(d?: Deck) {
    try { return d?.player.getPlayerState() === ST.PLAYING } catch { return false }
  }

  // ---------- arquivos locais ----------
  private initLocal() {
    if (this.audio) return
    const audio = new Audio()
    audio.crossOrigin = 'anonymous'
    audio.preload = 'auto'
    const ac = new AudioContext()
    const src = ac.createMediaElementSource(audio)
    const pre = ac.createGain()
    const filters = EQ_FREQS.map((f, i) => {
      const b = ac.createBiquadFilter()
      b.type = i === 0 ? 'lowshelf' : i === EQ_FREQS.length - 1 ? 'highshelf' : 'peaking'
      b.frequency.value = f
      b.Q.value = 1.1
      return b
    })
    const comp = ac.createDynamicsCompressor()
    const mono = ac.createGain()
    mono.channelInterpretation = 'speakers'
    const master = ac.createGain()
    let node: AudioNode = src
    for (const n of [pre, ...filters, comp, mono, master]) { node.connect(n); node = n }
    master.connect(ac.destination)

    audio.onplaying = () => { if (this.local) this.ev?.onPlaying(true) }
    audio.onpause = () => { if (this.local && !audio.ended) this.ev?.onPlaying(false) }
    audio.onended = () => { if (this.local) this.ev?.onEnded() }
    audio.onerror = () => { if (this.local) this.ev?.onError(0) }

    this.audio = audio; this.ac = ac; this.g = { pre, filters, comp, mono, master }
    this.applyGraph()
  }

  private applyGraph() {
    if (!this.g) return
    const { pre, filters, comp, mono, master } = this.g
    const e = this.eq
    filters.forEach((f, i) => { f.gain.value = e.on ? e.gains[i] || 0 : 0 })
    pre.gain.value = e.level === 'low' ? 0.7 : e.level === 'high' ? 1.35 : 1
    const useComp = e.normalize || e.level === 'high'
    comp.threshold.value = useComp ? -26 : 0
    comp.knee.value = useComp ? 24 : 0
    comp.ratio.value = useComp ? 10 : 1
    comp.attack.value = 0.004
    comp.release.value = 0.25
    mono.channelCount = e.mono ? 1 : 2
    mono.channelCountMode = e.mono ? 'explicit' : 'max'
    master.gain.value = this.master / 100
  }

  setEq(e: Eq) { this.eq = e; this.applyGraph() }

  private async playLocal(track: Track, startAt: number) {
    this.local = true // antes de pausar o YouTube, para ignorar os eventos dele
    this.nearFired = true
    this.initLocal()
    const audio = this.audio!
    this.finishRamp()
    this.decks.forEach((d) => { try { d.player.pauseVideo() } catch {}; d.videoId = null })
    this.ac!.resume()
    audio.src = `http://127.0.0.1:${LOCAL_PORT}/f/${track.id.slice(6)}`
    audio.playbackRate = this.rate
    if (startAt > 0) audio.addEventListener('loadedmetadata', () => { audio.currentTime = startAt }, { once: true })
    try { await audio.play() } catch { this.ev?.onError(0) }
  }

  // ---------- reprodução ----------
  async play(track: Track, fade: boolean, startAt = 0) {
    if (track.provider === 'local') return this.playLocal(track, startAt) // não depende da internet
    await this.ready
    if (this.local) { this.local = false; this.audio?.pause() }
    this.nearFired = false
    const old = this.decks[this.cur]
    const wasPlaying = this.isPlaying(old)
    this.finishRamp()
    if (fade && this.crossfade > 0 && wasPlaying) {
      const from = this.cur
      this.cur = 1 - this.cur
      const inc = this.decks[this.cur]
      this.setGain(inc, 0)
      inc.videoId = track.videoId
      inc.player.loadVideoById(track.videoId)
      const token = ++this.token
      this.pending = { ms: this.crossfade * 1000, from, token }
      // segurança: se o deck novo demorar a tocar, começa o fade mesmo assim
      setTimeout(() => { if (this.pending?.token === token) this.startRamp() }, 5000)
    } else {
      const other = this.decks[1 - this.cur]
      try { other.player.pauseVideo() } catch {}
      this.setGain(other, 0)
      this.setGain(old, 1)
      old.videoId = track.videoId
      old.player.loadVideoById({ videoId: track.videoId, startSeconds: startAt })
    }
  }

  private startRamp() {
    const pf = this.pending
    if (!pf) return
    this.pending = null
    const from = this.decks[pf.from]
    const to = this.decks[this.cur]
    this.ramp = { from, to }
    const t0 = performance.now()
    clearInterval(this.rampTimer)
    this.rampTimer = setInterval(() => {
      const t = Math.min(1, (performance.now() - t0) / pf.ms)
      this.setGain(to, Math.sin((t * Math.PI) / 2))
      this.setGain(from, Math.cos((t * Math.PI) / 2))
      if (t >= 1) this.finishRamp()
    }, 50)
  }

  private finishRamp() {
    clearInterval(this.rampTimer)
    this.pending = null
    if (this.ramp) {
      const { from, to } = this.ramp
      this.ramp = null
      this.setGain(to, 1)
      this.setGain(from, 0)
      try { from.player.pauseVideo() } catch {}
    }
  }

  pause() {
    if (this.local) return void this.audio?.pause()
    this.finishRamp(); try { this.decks[this.cur].player.pauseVideo() } catch {}
  }
  resume() {
    if (this.local) { this.ac?.resume(); return void this.audio?.play() }
    try { this.decks[this.cur].player.playVideo() } catch {}
  }
  stop() {
    if (this.local) return void this.audio?.pause()
    this.finishRamp(); this.decks.forEach((d) => { try { d.player.stopVideo() } catch {} })
  }
  seek(s: number) {
    if (this.local) { if (this.audio) this.audio.currentTime = s; return }
    this.finishRamp(); try { this.decks[this.cur].player.seekTo(s, true) } catch {}
  }
  setMaster(v: number) {
    this.master = v
    this.decks.forEach((d) => { try { d.player.setVolume(Math.round(v * d.gain)) } catch {} })
    if (this.g) this.g.master.gain.value = v / 100
  }
  setCrossfade(s: number) { this.crossfade = s }
  setRate(r: number) {
    this.rate = r
    this.decks.forEach((d) => { try { d.player.setPlaybackRate(r) } catch {} })
    if (this.audio) this.audio.playbackRate = r
  }

  private tick() {
    if (this.local) {
      const a = this.audio
      if (a && !a.paused) this.ev?.onTick(a.currentTime, isFinite(a.duration) ? a.duration : 0)
      return
    }
    const d = this.decks[this.cur]
    if (!d || !d.videoId) return
    let st = -1
    try { st = d.player.getPlayerState() } catch { return }
    if (st !== ST.PLAYING && st !== ST.BUFFERING) return
    const pos = d.player.getCurrentTime() || 0
    const dur = d.player.getDuration() || 0
    this.ev?.onTick(pos, dur)
    // Quando faltar pouco, pede ao app a próxima faixa para fazer o crossfade
    if (!this.nearFired && this.crossfade > 0 && dur > this.crossfade * 2 + 2 && dur - pos <= this.crossfade + 1) {
      this.nearFired = true
      this.ev?.onNearEnd()
    }
  }
}

export const engine = new Engine()
