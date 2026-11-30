import { useEffect, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { Card } from '../components/Card'
import type { Item, Shelf, Track } from '../types'

export function openItem(items: Item[], it: Item) {
  const st = useStore.getState()
  if (it.type === 'track') {
    const tracks = items.filter((x): x is Track => x.type === 'track')
    st.playQueue(tracks, tracks.indexOf(it))
  } else st.setPage({ name: 'collection', kind: it.type, id: it.id })
}

export function ShelfRow({ shelf }: { shelf: Shelf }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold">{shelf.title}</h2>
      <div className="flex gap-4 overflow-x-auto pb-2">
        {shelf.items.map((it, i) => <Card key={(it as any).id + i} item={it} onClick={() => openItem(shelf.items, it)} />)}
      </div>
    </section>
  )
}

export function Home() {
  const connected = useStore((s) => s.connected)
  const history = useStore((s) => s.history)
  const [shelves, setShelves] = useState<Shelf[] | null>(null)
  const [err, setErr] = useState('')

  const load = () => {
    setErr(''); setShelves(null)
    api.home().then(setShelves).catch((e) => setErr(e.message))
  }
  useEffect(load, [connected])

  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold">Início</h1>
      <p className="mb-6 text-sm text-white/50">
        {connected ? 'Recomendações do seu YouTube Music.' : 'Conecte o YouTube Music em Ajustes para ver recomendações personalizadas.'}
      </p>
      {history.length > 0 && <ShelfRow shelf={{ title: 'Tocadas recentemente', items: history.slice(0, 20) }} />}
      {err && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm">
          Não foi possível carregar as recomendações: {err}
          <button onClick={load} className="ml-3 underline">Tentar de novo</button>
        </div>
      )}
      {!shelves && !err && <div className="text-white/50">Carregando…</div>}
      {shelves?.map((s, i) => <ShelfRow key={i} shelf={s} />)}
    </div>
  )
}
