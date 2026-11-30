import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { Card } from '../components/Card'
import type { Collection } from '../types'

export function Library() {
  const connected = useStore((s) => s.connected)
  const setPage = useStore((s) => s.setPage)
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
      <div className="flex flex-wrap gap-5">
        {list?.map((c, i) => (
          <Card key={c.id + i} item={c} onClick={() => setPage({ name: 'collection', kind: c.type, id: c.id })} />
        ))}
      </div>
    </div>
  )
}
