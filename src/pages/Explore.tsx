import { useEffect, useState } from 'react'
import { api } from '../api'
import { ShelfRow } from './Home'
import type { Shelf } from '../types'

export function Explore() {
  const [shelves, setShelves] = useState<Shelf[] | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { api.explore().then(setShelves).catch((e) => setErr(e.message)) }, [])
  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold">Explorar</h1>
      <p className="mb-6 text-sm text-white/50">Lançamentos, paradas e seleções do YouTube Music.</p>
      {err && <div className="text-sm text-red-300">Não foi possível carregar: {err}</div>}
      {!shelves && !err && <div className="text-white/50">Carregando…</div>}
      {shelves?.map((s, i) => <ShelfRow key={i} shelf={s} />)}
      {shelves && !shelves.length && <div className="text-white/50">O YouTube Music não devolveu seleções agora.</div>}
    </div>
  )
}
