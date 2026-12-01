import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import { Icon } from '../components/Icon'
import { ShelfRow } from './Home'
import type { ArtistData, Track } from '../types'

export function ArtistPage({ id }: { id: string }) {
  const [data, setData] = useState<ArtistData | null>(null)
  const [err, setErr] = useState('')
  const followed = useStore((s) => s.followed.some((x) => x.id === id))

  useEffect(() => {
    setData(null); setErr('')
    api.artist(id).then(setData).catch((e) => setErr(e.message))
  }, [id])

  if (err) return <div className="p-6 text-sm text-red-300">Não foi possível abrir o artista: {err}</div>
  if (!data) return <div className="p-6 text-white/50">Carregando…</div>

  const songs = data.sections.find((s) => s.items.length && s.items.every((i) => i.type === 'track'))
  const top = (songs?.items as Track[] | undefined) ?? []
  const others = data.sections.filter((s) => s !== songs)
  const st = useStore.getState()

  return (
    <div className="p-6 pb-12">
      <div className="mb-8 flex items-end gap-6">
        <div className="h-48 w-48 shrink-0 overflow-hidden rounded-full bg-white/5">
          {data.cover && <img src={data.cover} alt="" className="h-full w-full object-cover" />}
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-4xl font-bold">{data.name}</h1>
          {data.subtitle && <p className="mt-1 text-sm text-white/50">{data.subtitle}</p>}
          <div className="mt-4 flex gap-3">
            <button disabled={!top.length} onClick={() => st.playQueue(top, 0)}
              className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-black disabled:opacity-40">
              <Icon name="play" size={18} /> Tocar
            </button>
            <button disabled={!top.length} onClick={() => st.startRadio(top[0])}
              className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm disabled:opacity-40">
              <Icon name="radio" size={18} /> Rádio
            </button>
            <button onClick={() => st.toggleFollow({ type: 'artist', id, title: data.name, subtitle: data.subtitle, cover: data.cover }, data.channelId)}
              className={'rounded-full border px-5 py-2 text-sm ' + (followed ? 'border-accent text-accent' : 'border-white/30')}>
              {followed ? 'Seguindo' : 'Seguir'}
            </button>
          </div>
        </div>
      </div>
      {top.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-2 text-lg font-semibold">{songs?.title || 'Músicas'}</h2>
          <TrackList tracks={top.slice(0, 10)} onPlay={(i) => st.playQueue(top, i)} />
        </section>
      )}
      {others.map((s, i) => <ShelfRow key={i} shelf={{ ...s, title: s.title || 'Mais' }} />)}
      {!data.sections.length && <div className="text-white/50">O YouTube Music não devolveu conteúdo para este artista.</div>}
    </div>
  )
}
