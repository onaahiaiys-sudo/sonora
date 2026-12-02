import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import { Icon } from '../components/Icon'

export function Local() {
  const lib = useStore((s) => s.localLibrary)
  const st = useStore.getState()
  const btn = 'flex items-center gap-2 rounded-full px-5 py-2 text-sm disabled:opacity-40 '
  return (
    <div className="p-6">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Arquivos locais</h1>
          <p className="mt-1 max-w-xl text-sm text-white/50">
            Músicas do seu computador (MP3, FLAC, WAV, OGG, M4A…). Aqui funcionam o equalizador, o áudio mono e a normalização de volume.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => st.importLocal('files')} className={btn + 'bg-white font-medium text-black'}><Icon name="plus" size={18} /> Adicionar arquivos</button>
          <button onClick={() => st.importLocal('folder')} className={btn + 'bg-white/10'}><Icon name="folder" size={18} /> Adicionar pasta</button>
          <button onClick={() => st.setPage({ name: 'settings' })} className={btn + 'bg-white/10'}>Equalizador</button>
        </div>
      </div>

      {lib.length > 0 && (
        <div className="mb-4 flex gap-3">
          <button onClick={() => st.playQueue(lib, 0)} className={btn + 'bg-white font-medium text-black'}><Icon name="play" size={18} /> Tocar tudo</button>
          <button onClick={() => {
            if (!useStore.getState().shuffle) useStore.getState().toggleShuffle()
            useStore.getState().playQueue(lib, Math.floor(Math.random() * lib.length))
          }} className={btn + 'bg-white/10'}><Icon name="shuffle" size={18} /> Aleatório</button>
        </div>
      )}

      {lib.length
        ? <TrackList tracks={lib} onPlay={(i) => st.playQueue(lib, i)} onRemove={(i) => st.removeLocal(lib[i].id)} />
        : (
          <div className="rounded-xl border border-dashed border-white/15 p-10 text-center text-white/50">
            Nenhuma música ainda. Use <b className="text-white/70">Adicionar arquivos</b> ou <b className="text-white/70">Adicionar pasta</b> para trazer suas músicas.
          </div>
        )}
      {lib.length > 0 && <p className="mt-4 text-xs text-white/30">Remover aqui só tira da lista do Sonora. O arquivo continua no seu computador.</p>}
    </div>
  )
}
