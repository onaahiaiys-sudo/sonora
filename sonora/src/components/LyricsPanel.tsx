import { useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { parseLrc, activeLine } from '../lrc'
import type { Lyrics } from '../types'

export function LyricsPanel() {
  const track = useStore((s) => s.queue[s.index])
  const position = useStore((s) => s.position)
  const [data, setData] = useState<Lyrics | null>(null)
  const [loading, setLoading] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!track) return
    let alive = true
    setData(null); setLoading(true)
    api.lyrics({ title: track.title, artist: track.artist, album: track.album, duration: track.duration, videoId: track.videoId })
      .then((d) => alive && setData(d))
      .catch(() => alive && setData({ synced: null, plain: null, source: null }))
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [track?.videoId])

  const lines = useMemo(() => (data?.synced ? parseLrc(data.synced) : []), [data])
  const active = lines.length ? activeLine(lines, position) : -1

  useEffect(() => {
    if (active < 0) return
    box.current?.querySelector<HTMLElement>(`[data-i="${active}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [active])

  if (loading) return <div className="p-8 text-white/50">Buscando letra…</div>
  if (!data || (!lines.length && !data.plain)) return <div className="p-8 text-white/50">Não encontramos a letra desta música.</div>

  return (
    <div ref={box} className="h-full overflow-y-auto px-8 py-10">
      {lines.length ? (
        <div className="space-y-4">
          {lines.map((l, i) => (
            <p key={i} data-i={i} onClick={() => useStore.getState().seek(l.t)}
              className={'cursor-pointer text-2xl font-semibold leading-snug transition-colors ' +
                (i === active ? 'text-white' : i < active ? 'text-white/30' : 'text-white/45')}>
              {l.text || '♪'}
            </p>
          ))}
        </div>
      ) : (
        <p className="whitespace-pre-line text-lg leading-relaxed text-white/80">{data.plain}</p>
      )}
      {data.source && <div className="mt-10 text-xs text-white/30">Letra: {data.source}</div>}
    </div>
  )
}
