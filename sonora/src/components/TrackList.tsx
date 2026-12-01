import type { Track } from '../types'
import { useStore } from '../store'
import { fmt } from '../util'
import { Icon } from './Icon'
import { ArtistLink } from './ArtistLink'
import { AddToPlaylist } from './AddToPlaylist'

export function TrackList({ tracks, onPlay, onRemove }: { tracks: Track[]; onPlay: (i: number) => void; onRemove?: (i: number) => void }) {
  const current = useStore((s) => s.queue[s.index])
  const liked = useStore((s) => s.liked)
  const explicitOk = useStore((s) => s.explicit)
  const { toggleLike, enqueue } = useStore.getState()
  return (
    <div className="flex flex-col">
      {tracks.map((t, i) => {
        const active = current?.videoId === t.videoId
        const isLiked = liked.some((x) => x.videoId === t.videoId)
        return (
          <div key={t.id + i} onDoubleClick={() => onPlay(i)}
            className={'group flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-white/5 ' + (!explicitOk && t.explicit ? 'opacity-40' : '')}>
            <button onClick={() => onPlay(i)} className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-white/5" aria-label={'Tocar ' + t.title}>
              {t.cover && <img src={t.cover} alt="" loading="lazy" className="h-full w-full object-cover" />}
              <span className="absolute inset-0 hidden items-center justify-center bg-black/50 group-hover:flex"><Icon name="play" /></span>
            </button>
            <div className="min-w-0 flex-1">
              <div className={'truncate text-sm ' + (active ? 'text-accent font-medium' : '')}>{t.title}{t.explicit && <span title="Conteúdo explícito" className="ml-2 rounded bg-white/20 px-1 text-[10px] text-white/70">E</span>}</div>
              <ArtistLink name={t.artist} className="text-xs text-white/50" />
            </div>
            <div className="hidden w-48 truncate text-xs text-white/40 lg:block">{t.album}</div>
            <div className="flex items-center gap-0.5 opacity-0 focus-within:opacity-100 group-hover:opacity-100">
              <button title="Tocar a seguir" onClick={() => enqueue(t, 'next')} className="rounded p-1.5 hover:bg-white/10"><Icon name="queue" size={18} /></button>
              <AddToPlaylist track={t} />
              {onRemove && <button title="Remover desta lista" onClick={() => onRemove(i)} className="rounded p-1.5 hover:bg-white/10"><Icon name="trash" size={18} /></button>}
            </div>
            <button title={isLiked ? 'Remover das curtidas' : 'Curtir'} onClick={() => toggleLike(t)}
              className={'rounded p-1.5 hover:bg-white/10 ' + (isLiked ? 'text-accent' : 'text-white/40')}>
              <Icon name={isLiked ? 'heartFill' : 'heart'} size={18} />
            </button>
            <div className="w-10 text-right text-xs tabular-nums text-white/40">{t.duration ? fmt(t.duration) : ''}</div>
          </div>
        )
      })}
    </div>
  )
}
