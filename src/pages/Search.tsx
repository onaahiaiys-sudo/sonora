import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import { Card } from '../components/Card'
import type { Collection, Track } from '../types'

export function Search() {
  const page = useStore((s) => s.page)
  const [q, setQ] = useState(page.name === 'search' ? page.q || '' : '')
  const [res, setRes] = useState<{ tracks: Track[]; collections: Collection[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (q.trim().length < 2) { setRes(null); return }
    setLoading(true); setErr('')
    const h = setTimeout(() => {
      api.search(q.trim()).then(setRes).catch((e) => setErr(e.message)).finally(() => setLoading(false))
    }, 400)
    return () => clearTimeout(h)
  }, [q])

  return (
    <div className="p-6">
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Músicas, álbuns, playlists"
        className="mb-6 w-full max-w-xl rounded-full bg-white/10 px-5 py-3 text-sm outline-none placeholder:text-white/40" />
      {loading && <div className="text-white/50">Buscando…</div>}
      {err && <div className="text-sm text-red-300">Erro na busca: {err}</div>}
      {res && (
        <>
          {res.tracks.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-2 text-lg font-semibold">Músicas</h2>
              <TrackList tracks={res.tracks} onPlay={(i) => useStore.getState().playQueue(res.tracks, i)} />
            </section>
          )}
          {res.collections.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Álbuns e playlists</h2>
              <div className="flex flex-wrap gap-4">
                {res.collections.map((c, i) => (
                  <Card key={c.id + i} item={c} onClick={() => useStore.getState().setPage({ name: 'collection', kind: c.type, id: c.id })} />
                ))}
              </div>
            </section>
          )}
          {!res.tracks.length && !res.collections.length && <div className="text-white/50">Nada encontrado para “{q}”.</div>}
        </>
      )}
    </div>
  )
}
