import { useEffect, useRef, useState } from 'react'
import { api, storage } from '../api'
import { useStore } from '../store'
import { TrackList } from '../components/TrackList'
import { Card } from '../components/Card'
import { goTo } from '../nav'
import { Icon } from '../components/Icon'
import type { SearchResult } from '../types'

const TABS = ['Tudo', 'Músicas', 'Artistas', 'Álbuns e playlists', 'Vídeos'] as const

export function Search() {
  const page = useStore((s) => s.page)
  const initial = page.name === 'search' ? page.q || '' : ''
  const [q, setQ] = useState(initial)
  const [sugg, setSugg] = useState<string[]>([])
  const [focus, setFocus] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [res, setRes] = useState<SearchResult | null>(null)
  const [tab, setTab] = useState<(typeof TABS)[number]>('Tudo')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const timer = useRef<any>(null)

  useEffect(() => { storage.get<string[]>('searchHistory', []).then(setHistory); if (initial) run(initial) }, [])

  const run = (term: string) => {
    term = term.trim()
    if (term.length < 2) return
    setQ(term); setFocus(false); setLoading(true); setErr(''); setTab('Tudo')
    api.search(term).then(setRes).catch((e) => setErr(e.message)).finally(() => setLoading(false))
    const h = [term, ...history.filter((x) => x !== term)].slice(0, 10)
    setHistory(h); storage.set('searchHistory', h)
  }

  // sugestões enquanto digita
  useEffect(() => {
    clearTimeout(timer.current)
    if (q.trim().length < 2) { setSugg([]); return }
    timer.current = setTimeout(() => api.suggest(q.trim()).then(setSugg).catch(() => setSugg([])), 250)
    return () => clearTimeout(timer.current)
  }, [q])

  const st = useStore.getState()
  const show = (t: (typeof TABS)[number]) => tab === 'Tudo' || tab === t
  const list = focus ? (q.trim().length >= 2 ? sugg : history) : []

  return (
    <div className="p-6">
      <div className="relative mb-4 max-w-xl">
        <form onSubmit={(e) => { e.preventDefault(); run(q) }}>
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} onFocus={() => setFocus(true)}
            placeholder="Músicas, artistas, álbuns, playlists"
            className="w-full rounded-full bg-white/10 px-5 py-3 text-sm outline-none placeholder:text-white/40" />
        </form>
        {focus && list.length > 0 && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setFocus(false)} />
            <div className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-[#1a1a21] py-1 shadow-xl">
              {q.trim().length < 2 && <div className="px-4 py-1 text-xs text-white/40">Buscas recentes</div>}
              {list.map((s) => (
                <button key={s} onClick={() => run(s)} className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-white/10">
                  <Icon name="search" size={16} className="text-white/40" /> {s}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {res && (
        <div className="mb-6 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={'rounded-full px-4 py-1.5 text-sm ' + (tab === t ? 'bg-white text-black' : 'bg-white/10')}>{t}</button>
          ))}
        </div>
      )}
      {loading && <div className="text-white/50">Buscando…</div>}
      {err && <div className="text-sm text-red-300">Erro na busca: {err}</div>}
      {res && !loading && (
        <>
          {show('Artistas') && res.artists.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-3 text-lg font-semibold">Artistas</h2>
              <div className="flex gap-4 overflow-x-auto pb-2">{res.artists.slice(0, 10).map((a) => <Card key={a.id} item={a} onClick={() => goTo(a)} />)}</div>
            </section>
          )}
          {show('Músicas') && res.tracks.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-2 text-lg font-semibold">Músicas</h2>
              <TrackList tracks={res.tracks} onPlay={(i) => st.playQueue(res.tracks, i)} />
            </section>
          )}
          {show('Álbuns e playlists') && res.collections.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-3 text-lg font-semibold">Álbuns e playlists</h2>
              <div className="flex flex-wrap gap-4">{res.collections.map((c, i) => <Card key={c.id + i} item={c} onClick={() => goTo(c)} />)}</div>
            </section>
          )}
          {show('Vídeos') && res.videos.length > 0 && (
            <section className="mb-8">
              <h2 className="mb-2 text-lg font-semibold">Vídeos</h2>
              <TrackList tracks={res.videos} onPlay={(i) => st.playQueue(res.videos, i)} />
            </section>
          )}
          {!res.tracks.length && !res.collections.length && !res.artists.length && !res.videos.length && <div className="text-white/50">Nada encontrado para “{q}”.</div>}
        </>
      )}
    </div>
  )
}
