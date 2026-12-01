import { useState } from 'react'
import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import { Icon } from '../components/Icon'

export function PlaylistPage({ id }: { id: string }) {
  const pl = useStore((s) => s.playlists.find((p) => p.id === id))
  const [confirm, setConfirm] = useState(false)
  const st = useStore.getState()

  if (!pl) return <div className="p-6 text-white/50">Playlist não encontrada.</div>
  return (
    <div className="p-6">
      <div className="mb-6 flex items-end gap-5">
        <div className="grid h-44 w-44 shrink-0 grid-cols-2 overflow-hidden rounded-lg bg-white/5">
          {pl.tracks.slice(0, 4).map((t, i) => <img key={i} src={t.cover} alt="" className="h-full w-full object-cover" />)}
        </div>
        <div className="min-w-0">
          <input defaultValue={pl.name} key={pl.id + pl.name}
            onBlur={(e) => st.renamePlaylist(pl.id, e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="w-full max-w-lg rounded bg-transparent text-3xl font-bold outline-none hover:bg-white/5 focus:bg-white/10" aria-label="Nome da playlist" />
          <p className="mt-1 text-sm text-white/50">{pl.tracks.length} músicas · salva neste computador</p>
          <div className="mt-4 flex gap-3">
            <button disabled={!pl.tracks.length} onClick={() => st.playQueue(pl.tracks, 0)}
              className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-black disabled:opacity-40">
              <Icon name="play" size={18} /> Tocar
            </button>
            <button disabled={!pl.tracks.length} onClick={() => {
              if (!useStore.getState().shuffle) useStore.getState().toggleShuffle()
              useStore.getState().playQueue(pl.tracks, Math.floor(Math.random() * pl.tracks.length))
            }} className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm disabled:opacity-40">
              <Icon name="shuffle" size={18} /> Aleatório
            </button>
            <button onClick={() => { if (!confirm) return setConfirm(true); st.deletePlaylist(pl.id); st.setPage({ name: 'home' }) }}
              onBlur={() => setConfirm(false)}
              className={'rounded-full px-5 py-2 text-sm ' + (confirm ? 'bg-red-500/80' : 'bg-white/10')}>
              {confirm ? 'Confirmar exclusão' : 'Apagar'}
            </button>
          </div>
        </div>
      </div>
      {pl.tracks.length
        ? <TrackList tracks={pl.tracks} onPlay={(i) => st.playQueue(pl.tracks, i)} onRemove={(i) => st.removeFromPlaylist(pl.id, pl.tracks[i].videoId)} />
        : <div className="text-white/50">Vazia. Use o botão + em qualquer música para adicionar aqui.</div>}
    </div>
  )
}
