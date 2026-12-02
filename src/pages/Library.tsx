import { useEffect, useState, type FormEvent } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { goTo } from '../nav'
import { Icon } from '../components/Icon'
import type { Collection } from '../types'

type Tile = { key: string; title: string; subtitle: string; cover?: string; covers?: string[]; round?: boolean; kind: 'playlist' | 'artist' | 'album'; onClick: () => void }
const FILTERS = [['all', 'Tudo'], ['playlist', 'Playlists'], ['artist', 'Artistas'], ['album', 'Álbuns']] as const

function Art({ t, size }: { t: Tile; size: string }) {
  const shape = t.round ? 'rounded-full' : 'rounded-lg'
  if (t.covers && t.covers.length > 1) {
    return <div className={`grid ${size} grid-cols-2 overflow-hidden bg-white/5 ${shape}`}>{t.covers.slice(0, 4).map((c, i) => <img key={i} src={c} alt="" className="h-full w-full object-cover" />)}</div>
  }
  const c = t.cover || t.covers?.[0]
  return <div className={`${size} shrink-0 overflow-hidden bg-white/5 ${shape}`}>{c && <img src={c} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
}

export function Library() {
  const connected = useStore((s) => s.connected)
  const compact = useStore((s) => s.compact)
  const playlists = useStore((s) => s.playlists)
  const followed = useStore((s) => s.followed)
  const saved = useStore((s) => s.savedAlbums)
  const setPage = useStore((s) => s.setPage)
  const [yt, setYt] = useState<Collection[] | null>(null)
  const [err, setErr] = useState('')
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>('all')
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')

  useEffect(() => {
    if (!connected) { setYt(null); return }
    api.library().then(setYt).catch((e) => setErr(e.message))
  }, [connected])

  const fromCol = (c: Collection): Tile => ({ key: c.type + c.id, title: c.title, subtitle: c.subtitle, cover: c.cover, round: c.type === 'artist', kind: c.type, onClick: () => goTo(c) })
  const tiles: Tile[] = [
    ...playlists.map((p): Tile => ({ key: 'sp' + p.id, title: p.name, subtitle: `Playlist · ${p.tracks.length} músicas`, covers: p.tracks.slice(0, 4).map((t) => t.cover), kind: 'playlist', onClick: () => setPage({ name: 'playlist', id: p.id }) })),
    ...followed.map(fromCol),
    ...saved.map(fromCol),
    ...(yt || []).filter((c) => !followed.some((f) => f.id === c.id) && !saved.some((f) => f.id === c.id)).map(fromCol),
  ].filter((t) => filter === 'all' || t.kind === filter)

  const create = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const id = useStore.getState().createPlaylist(name)
    setName(''); setNaming(false); setPage({ name: 'playlist', id })
  }

  return (
    <div className="p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Biblioteca</h1>
        {naming ? (
          <form onSubmit={create} className="flex gap-2">
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome da playlist"
              className="w-64 rounded-full bg-white/10 px-4 py-2 text-sm outline-none placeholder:text-white/40" />
            <button className="rounded-full bg-white px-4 py-2 text-sm font-medium text-black">Criar</button>
            <button type="button" onClick={() => setNaming(false)} className="rounded-full bg-white/10 px-4 py-2 text-sm">Cancelar</button>
          </form>
        ) : (
          <button onClick={() => setNaming(true)} className="flex items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-medium text-black">
            <Icon name="plus" size={18} /> Nova playlist
          </button>
        )}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => (
          <button key={k} onClick={() => setFilter(k)} className={'rounded-full px-4 py-1.5 text-sm ' + (filter === k ? 'bg-white text-black' : 'bg-white/10')}>{l}</button>
        ))}
      </div>

      {!connected && <div className="mb-6 rounded-lg bg-white/5 p-4 text-sm text-white/60">Conecte o YouTube Music em <button onClick={() => setPage({ name: 'settings' })} className="underline">Ajustes</button> para ver também as playlists da sua conta.</div>}
      {err && <div className="mb-4 text-sm text-red-300">Erro ao carregar a biblioteca do YouTube Music: {err}</div>}
      {connected && !yt && !err && <div className="mb-4 text-sm text-white/50">Carregando sua conta…</div>}
      {!tiles.length && <div className="text-white/50">Nada por aqui ainda. Crie uma playlist, siga um artista ou salve um álbum.</div>}

      {compact ? (
        <div className="flex flex-col">
          {tiles.map((t) => (
            <button key={t.key} onClick={t.onClick} className="flex items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-white/5">
              <Art t={t} size="h-10 w-10" />
              <div className="min-w-0"><div className="truncate text-sm">{t.title}</div><div className="truncate text-xs text-white/50">{t.subtitle}</div></div>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-5">
          {tiles.map((t) => (
            <button key={t.key} onClick={t.onClick} className="group w-40 shrink-0 text-left">
              <Art t={t} size="aspect-square w-40" />
              <div className={'mt-2 truncate text-sm font-medium ' + (t.round ? 'text-center' : '')}>{t.title}</div>
              <div className={'truncate text-xs text-white/50 ' + (t.round ? 'text-center' : '')}>{t.subtitle}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
