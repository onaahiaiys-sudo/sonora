import { useEffect, useState } from 'react'
import { useStore, RATES } from '../store'
import { fmt } from '../util'
import { Icon } from './Icon'
import { Menu, MenuItem } from './Menu'
import { ArtistLink } from './ArtistLink'
import { AddToPlaylist } from './AddToPlaylist'

const hhmm = (ts: number) => new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

export function PlayerBar() {
  const s = useStore()
  const t = s.queue[s.index]
  const [drag, setDrag] = useState<number | null>(null)
  const pos = drag ?? s.position
  const sleeping = s.sleepAt !== null || s.sleepEnd

  // Teclas de mídia do sistema
  useEffect(() => {
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    if (t) ms.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album, artwork: t.cover ? [{ src: t.cover, sizes: '544x544' }] : [] })
    ms.setActionHandler('play', () => useStore.getState().togglePlay())
    ms.setActionHandler('pause', () => useStore.getState().togglePlay())
    ms.setActionHandler('nexttrack', () => useStore.getState().next())
    ms.setActionHandler('previoustrack', () => useStore.getState().prev())
  }, [t?.videoId])

  const btn = 'rounded-full p-2 hover:bg-white/10 '
  return (
    <footer className="relative z-[60] flex h-[88px] shrink-0 items-center gap-4 border-t border-white/10 bg-[#101015] px-4">
      {s.error && <div className="absolute -top-9 left-1/2 -translate-x-1/2 rounded-md bg-red-500/90 px-3 py-1 text-xs">{s.error}</div>}

      <div className="flex w-[26%] min-w-0 items-center gap-3">
        <button onClick={() => t && s.setNowOpen(!s.nowOpen)} className="h-14 w-14 shrink-0 overflow-hidden rounded bg-white/5" aria-label="Abrir tela de reprodução">
          {t?.cover && <img src={t.cover} alt="" className="h-full w-full object-cover" />}
        </button>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">{t?.title ?? 'Nada tocando'}</div>
          {t ? <ArtistLink name={t.artist} id={t.artistId} className="text-xs text-white/50" /> : <div className="text-xs text-white/50">Escolha uma música</div>}
        </div>
        {t && (
          <div className="flex shrink-0 items-center">
            <button onClick={() => s.toggleLike(t)} aria-label="Curtir" className={'rounded-full p-1.5 hover:bg-white/10 ' + (s.isLiked(t) ? 'text-accent' : 'text-white/50')}>
              <Icon name={s.isLiked(t) ? 'heartFill' : 'heart'} size={18} />
            </button>
            <AddToPlaylist track={t} up />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center gap-1">
        <div className="flex items-center gap-2">
          <button onClick={s.toggleShuffle} title="Aleatório (S)" className={btn + (s.shuffle ? 'text-accent' : 'text-white/60')}><Icon name="shuffle" /></button>
          <button onClick={s.prev} title="Anterior (P)" className={btn}><Icon name="prev" size={24} /></button>
          <button onClick={s.togglePlay} title="Tocar/Pausar (Espaço)" className="rounded-full bg-white p-2 text-black hover:scale-105">
            <Icon name={s.playing ? 'pause' : 'play'} size={26} />
          </button>
          <button onClick={s.next} title="Próxima (N)" className={btn}><Icon name="next" size={24} /></button>
          <button onClick={s.cycleRepeat} title={'Repetir (R): ' + s.repeat} className={btn + (s.repeat !== 'off' ? 'text-accent' : 'text-white/60') + ' relative'}>
            <Icon name="repeat" />
            {s.repeat === 'one' && <span className="absolute right-0.5 top-0.5 text-[9px] font-bold">1</span>}
          </button>
        </div>
        <div className="flex w-full max-w-xl items-center gap-2 text-xs tabular-nums text-white/50">
          <span className="w-10 text-right">{fmt(pos)}</span>
          <input type="range" min={0} max={Math.max(s.duration, 1)} step={1} value={Math.min(pos, s.duration || 0)}
            onChange={(e) => setDrag(Number(e.target.value))}
            onMouseUp={() => { if (drag !== null) { s.seek(drag); setDrag(null) } }}
            onKeyUp={() => { if (drag !== null) { s.seek(drag); setDrag(null) } }}
            className="h-1 flex-1" aria-label="Progresso" />
          <span className="w-10">{fmt(s.duration)}</span>
        </div>
      </div>

      <div className="flex w-[34%] items-center justify-end gap-0.5">
        <button onClick={() => t && s.setNowOpen(!s.nowOpen)} title="Letra" className={btn + (s.nowOpen ? 'text-accent' : 'text-white/60')}><Icon name="mic" /></button>
        <button onClick={() => { s.setVideoMode(!s.videoMode); if (t && !s.videoMode) s.setNowOpen(true) }} title="Modo vídeo" className={btn + (s.videoMode ? 'text-accent' : 'text-white/60')}><Icon name="video" /></button>
        <button onClick={() => s.setMini(true)} title="Mini player" className={btn + 'text-white/60'}><Icon name="mini" /></button>
        <button onClick={s.toggleQueue} title="Fila (Q)" className={btn + (s.queueOpen ? 'text-accent' : 'text-white/60')}><Icon name="queue" /></button>

        <Menu trigger={(toggle) => (
          <button onClick={toggle} title="Timer para dormir" className={btn + (sleeping ? 'text-accent' : 'text-white/60')}><Icon name="moon" /></button>
        )}>
          {(close) => (
            <>
              <div className="px-3 pb-1 pt-2 text-xs text-white/40">
                {s.sleepAt ? `Desliga às ${hhmm(s.sleepAt)}` : s.sleepEnd ? 'Desliga ao fim da faixa' : 'Timer para dormir'}
              </div>
              {[15, 30, 45, 60, 90].map((m) => <MenuItem key={m} onClick={() => { s.setSleep(m); close() }}>{m} minutos</MenuItem>)}
              <MenuItem onClick={() => { s.setSleep('end'); close() }}>Ao fim desta faixa</MenuItem>
              {sleeping && <MenuItem onClick={() => { s.setSleep(null); close() }}>Cancelar timer</MenuItem>}
            </>
          )}
        </Menu>

        <Menu trigger={(toggle) => (
          <button onClick={toggle} title="Velocidade" className={'rounded-full px-2 py-1.5 text-xs font-semibold hover:bg-white/10 ' + (s.rate !== 1 ? 'text-accent' : 'text-white/60')}>{s.rate}x</button>
        )}>
          {(close) => RATES.map((r) => <MenuItem key={r} active={r === s.rate} onClick={() => { s.setRate(r); close() }}>{r === 1 ? 'Normal' : r + 'x'}</MenuItem>)}
        </Menu>

        <button onClick={s.toggleMute} title="Mudo (M)" className={btn + 'ml-1 text-white/60'}><Icon name={s.volume === 0 ? 'mute' : 'volume'} size={18} /></button>
        <input type="range" min={0} max={100} value={s.volume} onChange={(e) => s.setVolume(Number(e.target.value))} className="w-20" aria-label="Volume" />
      </div>
    </footer>
  )
}
