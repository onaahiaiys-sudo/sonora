import { useStore } from '../store'
import { fmt } from '../util'
import { Icon } from './Icon'

// Janela compacta, sempre por cima das outras
export function MiniPlayer() {
  const s = useStore()
  const t = s.queue[s.index]
  const btn = 'rounded-full p-1.5 hover:bg-white/10 '
  return (
    <div className="flex h-screen items-center gap-3 bg-[#101015] p-3">
      <div className="h-[130px] w-[130px] shrink-0 overflow-hidden rounded-lg bg-white/5">
        {t?.cover && <img src={t.cover} alt="" className="h-full w-full object-cover" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch py-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">{t?.title ?? 'Nada tocando'}</div>
            <div className="truncate text-xs text-white/50">{t?.artist}</div>
          </div>
          <button onClick={() => s.setMini(false)} title="Voltar ao app" aria-label="Voltar ao app" className={btn + 'shrink-0 text-white/60'}><Icon name="mini" size={18} /></button>
        </div>
        <div>
          <input type="range" min={0} max={Math.max(s.duration, 1)} value={Math.min(s.position, s.duration || 0)}
            onChange={(e) => s.seek(Number(e.target.value))} className="h-1 w-full" aria-label="Progresso" />
          <div className="flex justify-between text-[10px] tabular-nums text-white/40"><span>{fmt(s.position)}</span><span>{fmt(s.duration)}</span></div>
        </div>
        <div className="flex items-center justify-center gap-1">
          <button onClick={s.prev} className={btn} aria-label="Anterior"><Icon name="prev" size={22} /></button>
          <button onClick={s.togglePlay} className="rounded-full bg-white p-1.5 text-black" aria-label="Tocar/Pausar"><Icon name={s.playing ? 'pause' : 'play'} size={24} /></button>
          <button onClick={s.next} className={btn} aria-label="Próxima"><Icon name="next" size={22} /></button>
          {t && <button onClick={() => s.toggleLike(t)} className={btn + (s.isLiked(t) ? 'text-accent' : 'text-white/50')} aria-label="Curtir"><Icon name={s.isLiked(t) ? 'heartFill' : 'heart'} size={18} /></button>}
        </div>
      </div>
    </div>
  )
}
