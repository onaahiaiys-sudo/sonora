import { useStore } from '../store'
import { TrackList } from '../components/TrackList'

export function Liked() {
  const liked = useStore((s) => s.liked)
  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold">Curtidas</h1>
      <p className="mb-6 text-sm text-white/50">Músicas que você curtiu no Sonora (guardadas neste computador).</p>
      {liked.length
        ? <TrackList tracks={liked} onPlay={(i) => useStore.getState().playQueue(liked, i)} />
        : <div className="text-white/50">Toque no coração de uma música para ela aparecer aqui.</div>}
    </div>
  )
}
