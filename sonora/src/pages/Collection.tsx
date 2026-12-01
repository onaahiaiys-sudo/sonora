import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import { Icon } from '../components/Icon'
import type { Track } from '../types'

export function CollectionPage({ kind, id }: { kind: 'playlist' | 'album'; id: string }) {
  const [data, setData] = useState<{ title: string; subtitle: string; cover: string; tracks: Track[] } | null>(null)
  const [err, setErr] = useState('')
  const saved = useStore((s) => s.savedAlbums.some((x) => x.id === id))

  useEffect(() => {
    setData(null); setErr('')
    api.collection(kind, id).then((d) => { setData(d); if (id === 'LM') useStore.getState().mergeLiked(d.tracks) }).catch((e) => setErr(e.message))
  }, [kind, id])

  if (err) return <div className="p-6 text-sm text-red-300">Não foi possível abrir: {err}</div>
  if (!data) return <div className="p-6 text-white/50">Carregando…</div>

  const st = useStore.getState()
  return (
    <div className="p-6">
      <div className="mb-6 flex items-end gap-5">
        <div className="h-44 w-44 shrink-0 overflow-hidden rounded-lg bg-white/5">
          {data.cover && <img src={data.cover} alt="" className="h-full w-full object-cover" />}
        </div>
        <div>
          <h1 className="text-3xl font-bold">{data.title || (id === 'LM' ? 'Músicas que você curtiu' : 'Playlist')}</h1>
          <p className="mt-1 text-sm text-white/50">{data.subtitle} {data.tracks.length ? `· ${data.tracks.length} músicas` : ''}</p>
          <div className="mt-4 flex gap-3">
            <button onClick={() => st.playQueue(data.tracks, 0)} className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-black">
              <Icon name="play" size={18} /> Tocar
            </button>
            <button onClick={() => {
              if (!useStore.getState().shuffle) useStore.getState().toggleShuffle()
              useStore.getState().playQueue(data.tracks, Math.floor(Math.random() * data.tracks.length))
            }} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm">
              <Icon name="shuffle" size={18} /> Aleatório
            </button>
            {kind === 'album' && (
              <button onClick={() => st.toggleSaveAlbum({ type: 'album', id, title: data.title, subtitle: data.subtitle, cover: data.cover })}
                className={'flex items-center gap-2 rounded-full border px-5 py-2 text-sm ' + (saved ? 'border-accent text-accent' : 'border-white/30')}>
                <Icon name={saved ? 'check' : 'plus'} size={18} /> {saved ? 'Na biblioteca' : 'Salvar'}
              </button>
            )}
            <button onClick={() => { navigator.clipboard.writeText(kind === 'album' ? 'https://music.youtube.com/browse/' + id : 'https://music.youtube.com/playlist?list=' + id.replace(/^VL/, '')); st.showToast('Link copiado') }}
              className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm">
              <Icon name="copy" size={18} /> Copiar link
            </button>
          </div>
        </div>
      </div>
      <TrackList tracks={data.tracks} onPlay={(i) => useStore.getState().playQueue(data.tracks, i)} />
    </div>
  )
}
