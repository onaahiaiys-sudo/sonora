import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { Card } from '../components/Card'
import type { Collection } from '../types'

export function Library() {
  const connected = useStore((s) => s.connected)
  const setPage = useStore((s) => s.setPage)
  const compact = useStore((s) => s.compact)
  const [list, setList] = useState<Collection[] | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!connected) return
    api.library().then(setList).catch((e) => setErr(e.message))
  }, [connected])

  if (!connected) {
    return (
      <div className="p-6">
        <h1 className="mb-2 text-2xl font-bold">Biblioteca</h1>
        <p className="mb-4 text-white/60">Conecte sua conta do YouTube Music para ver suas playlists aqui.</p>
        <button onClick={() => setPage({ name: 'settings' })} className="rounded-full bg-white px-5 py-2 text-sm font-medium text-black">Ir para Ajustes</button>
      </div>
    )
  }
  return (
    <div className="p-6">
      <h1 className="mb-6 text-2xl font-bold">Biblioteca</h1>
      {err && <div className="mb-4 text-sm text-red-300">Erro: {err}</div>}
      {!list && !err && <div className="text-white/50">Carregando…</div>}
      {compact ? (
        <div className="flex flex-col">
          {list?.map((c, i) => (
            <button key={c.id + i} onClick={() => setPage({ name: 'collection', kind: c.type, id: c.id })}
              className="flex items-center gap-3 rounded-md px-2 py-1.5 text-left hover:bg-white/5">
              <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-white/5">{c.cover && <img src={c.cover} alt="" className="h-full w-full object-cover" />}</div>
              <div className="min-w-0"><div className="truncate text-sm">{c.title}</div><div className="truncate text-xs text-white/50">{c.subtitle}</div></div>
            </button>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-5">
          {list?.map((c, i) => (
            <Card key={c.id + i} item={c} onClick={() => setPage({ name: 'collection', kind: c.type, id: c.id })} />
          ))}
        </div>
      )}
    </div>
  )
}
