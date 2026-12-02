import { useState } from 'react'
import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import { Icon } from '../components/Icon'

export function PlaylistPage({ id }: { id: string }) {
  const pl = useStore((s) => s.playlists.find((p) => p.id === id))
  const connected = useStore((s) => s.connected)
  const [confirm, setConfirm] = useState(false)
  const st = useStore.getState()

  if (!pl) return <div className="p-6 text-white/50">Playlist não encontrada.</div>
  const secondary = 'flex items-center gap-2 rounded-full bg-white/10 px-5 py-2 text-sm disabled:opacity-40'
  return (
    <div className="p-6">
      <div className="mb-6 flex items-end gap-5">
        <div className="grid h-44 w-44 shrink-0 grid-cols-2 overflow-hidden rounded-lg bg-white/5">
          {pl.tracks.slice(0, 4).map((t, i) => <img key={i} src={t.cover} alt="" className="h-full w-full object-cover" />)}
        </div>
        <div className="min-w-0 flex-1">
          <input defaultValue={pl.name} key={pl.id + pl.name}
            onBlur={(e) => st.setPlaylistMeta(pl.id, { name: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="w-full max-w-lg rounded bg-transparent text-3xl font-bold outline-none hover:bg-white/5 focus:bg-white/10" aria-label="Nome da playlist" />
          <input defaultValue={pl.description || ''} placeholder="Adicionar uma descrição" key={'d' + pl.id}
            onBlur={(e) => st.setPlaylistMeta(pl.id, { description: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="mt-1 w-full max-w-lg rounded bg-transparent text-sm text-white/60 outline-none placeholder:text-white/30 hover:bg-white/5 focus:bg-white/10" aria-label="Descrição" />
          <p className="mt-1 text-xs text-white/40">{pl.tracks.length} músicas · {pl.ytId ? 'sincronizada com o YouTube Music' : 'salva só neste computador'}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button disabled={!pl.tracks.length} onClick={() => st.playQueue(pl.tracks, 0)}
              className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-black disabled:opacity-40">
              <Icon name="play" size={18} /> Tocar
            </button>
            <button disabled={!pl.tracks.length} onClick={() => {
              if (!useStore.getState().shuffle) useStore.getState().toggleShuffle()
              useStore.getState().playQueue(pl.tracks, Math.floor(Math.random() * pl.tracks.length))
            }} className={secondary}><Icon name="shuffle" size={18} /> Aleatório</button>
            {pl.ytId ? (
              <button onClick={() => { navigator.clipboard.writeText('https://music.youtube.com/playlist?list=' + pl.ytId); st.showToast('Link copiado') }} className={secondary}>
                <Icon name="copy" size={18} /> Copiar link
              </button>
            ) : (
              <button disabled={!pl.tracks.length || !connected} onClick={() => st.syncPlaylistToYt(pl.id)}
                title={connected ? 'Cria esta playlist na sua conta do YouTube Music' : 'Conecte o YouTube Music em Ajustes'} className={secondary}>
                Enviar ao YouTube Music
              </button>
            )}
            <button onClick={() => { if (!confirm) return setConfirm(true); st.deletePlaylist(pl.id); st.setPage({ name: 'library' }) }}
              onBlur={() => setConfirm(false)}
              className={'rounded-full px-5 py-2 text-sm ' + (confirm ? 'bg-red-500/80' : 'bg-white/10')}>
              {confirm ? 'Confirmar exclusão' : 'Apagar'}
            </button>
          </div>
        </div>
      </div>
      {pl.tracks.length
        ? <TrackList tracks={pl.tracks} onPlay={(i) => st.playQueue(pl.tracks, i)}
            onRemove={(i) => st.removeFromPlaylist(pl.id, pl.tracks[i].videoId)}
            onMove={(from, to) => st.reorderPlaylist(pl.id, from, to)} />
        : <div className="text-white/50">Vazia. Use o botão + ou o clique direito em qualquer música para adicionar aqui.</div>}
      {pl.tracks.length > 1 && <p className="mt-4 text-xs text-white/30">Arraste as músicas para mudar a ordem (a ordem não é espelhada no YouTube Music).</p>}
    </div>
  )
}
