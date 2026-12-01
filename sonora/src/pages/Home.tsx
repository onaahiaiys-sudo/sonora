import { useEffect, useMemo, useState } from 'react'
import { api } from '../api'
import { useStore } from '../store'
import { Card } from '../components/Card'
import { openItem } from '../nav'
import type { Shelf, Track } from '../types'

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
  const stats = useStore((s) => s.stats)
  const [shelves, setShelves] = useState<Shelf[] | null>(null)
  const [mix, setMix] = useState<Shelf | null>(null)
  const [err, setErr] = useState('')

  const load = () => {
    setErr(''); setShelves(null)
    api.home().then(setShelves).catch((e) => setErr(e.message))
  }
  useEffect(load, [connected])

  // "Feito para você": rádio a partir da música que você mais ouviu
  const top = useMemo(() => (Object.values(stats.tracks) as { t: Track; n: number }[]).sort((a, b) => b.n - a.n)[0]?.t, [stats])
  useEffect(() => {
    if (!top) return
    api.upNext(top.videoId)
      .then((more: Track[]) => setMix({ title: `Porque você ouve “${top.title}”`, items: more.filter((x) => x.videoId !== top.videoId).slice(0, 20) }))
      .catch(() => {})
  }, [top?.videoId])

  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold">Início</h1>
      <p className="mb-6 text-sm text-white/50">
        {connected ? 'Recomendações do seu YouTube Music.' : 'Conecte o YouTube Music em Ajustes para ver recomendações personalizadas.'}
      </p>
      {history.length > 0 && <ShelfRow shelf={{ title: 'Tocadas recentemente', items: history.slice(0, 20) }} />}
      {mix && mix.items.length > 0 && <ShelfRow shelf={mix} />}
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
