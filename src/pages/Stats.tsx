import { useMemo } from 'react'
import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import type { Track } from '../types'

export function Stats() {
  const stats = useStore((s) => s.stats)
  const topTracks = useMemo(() => (Object.values(stats.tracks) as { t: Track; n: number }[]).sort((a, b) => b.n - a.n).slice(0, 10), [stats])
  const topArtists = useMemo(() => (Object.entries(stats.artists) as [string, number][]).sort((a, b) => b[1] - a[1]).slice(0, 8), [stats])
  const hours = stats.seconds / 3600
  const max = topArtists[0]?.[1] || 1

  if (!stats.plays) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-2xl font-bold">Seu resumo</h1>
        <p className="text-white/50">Ouça algumas músicas e volte aqui: o Sonora conta o que você mais toca.</p>
      </div>
    )
  }
  const tracks = topTracks.map((x) => x.t)
  return (
    <div className="max-w-4xl p-6 pb-12">
      <h1 className="mb-1 text-2xl font-bold">Seu resumo</h1>
      <p className="mb-6 text-sm text-white/50">Feito com o que você ouviu neste computador.</p>
      <div className="mb-8 grid grid-cols-3 gap-4">
        {[
          [String(stats.plays), 'reproduções'],
          [hours >= 1 ? hours.toFixed(1) + ' h' : Math.round(stats.seconds / 60) + ' min', 'de música'],
          [String(Object.keys(stats.artists).length), 'artistas diferentes'],
        ].map(([v, l]) => (
          <div key={l} className="rounded-lg bg-white/5 p-4">
            <div className="text-3xl font-bold text-accent">{v}</div>
            <div className="text-xs text-white/50">{l}</div>
          </div>
        ))}
      </div>
      <h2 className="mb-3 text-lg font-semibold">Artistas mais ouvidos</h2>
      <div className="mb-8 space-y-2">
        {topArtists.map(([name, n], i) => (
          <div key={name} className="flex items-center gap-3 text-sm">
            <span className="w-5 text-right text-white/40">{i + 1}</span>
            <span className="w-44 truncate">{name}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-accent" style={{ width: (n / max) * 100 + '%' }} /></div>
            <span className="w-8 text-right text-xs tabular-nums text-white/50">{n}</span>
          </div>
        ))}
      </div>
      <h2 className="mb-2 text-lg font-semibold">Músicas mais ouvidas</h2>
      <TrackList tracks={tracks} onPlay={(i) => useStore.getState().playQueue(tracks, i)} />
    </div>
  )
}
