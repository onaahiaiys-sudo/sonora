import { useState } from 'react'
import { useStore } from '../store'
import { Icon } from './Icon'

export function QueuePanel() {
  const queue = useStore((s) => s.queue)
  const index = useStore((s) => s.index)
  const fetching = useStore((s) => s.fetching)
  const { playIndex, removeAt, moveQueue, clearUpcoming, toggleQueue } = useStore.getState()
  const [drag, setDrag] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)

  const now = queue[index]
  return (
    <aside className="flex w-[340px] shrink-0 flex-col border-l border-white/10 bg-[#101015]">
      <div className="flex items-center justify-between px-4 py-3">
        <h2 className="text-base font-semibold">Fila</h2>
        <div className="flex items-center gap-1">
          <button onClick={() => { const id = useStore.getState().saveQueueAsPlaylist(); if (id) useStore.getState().setPage({ name: 'playlist', id }) }}
            title="Salvar a fila como playlist" className="rounded px-2 py-1 text-xs text-white/60 hover:bg-white/10">Salvar</button>
          <button onClick={clearUpcoming} className="rounded px-2 py-1 text-xs text-white/60 hover:bg-white/10">Limpar</button>
          <button onClick={toggleQueue} aria-label="Fechar fila" className="rounded p-1.5 hover:bg-white/10"><Icon name="close" size={18} /></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-3">
        {now && (
          <>
            <div className="px-2 pb-1 pt-2 text-xs text-white/40">Tocando agora</div>
            <Row t={now} active />
          </>
        )}
        <div className="px-2 pb-1 pt-4 text-xs text-white/40">A seguir {fetching && '· buscando recomendações…'}</div>
        {queue.slice(index + 1).map((t, k) => {
          const i = index + 1 + k
          return (
            <div key={t.id + i} draggable
              onDragStart={() => setDrag(i)}
              onDragOver={(e) => { e.preventDefault(); setOver(i) }}
              onDragEnd={() => { setDrag(null); setOver(null) }}
              onDrop={() => { if (drag !== null) moveQueue(drag, i); setDrag(null); setOver(null) }}
              className={'group flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-white/5 ' + (over === i && drag !== i ? 'border-t-2 border-accent' : '')}>
              <button onClick={() => playIndex(i)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <Cover src={t.cover} />
                <div className="min-w-0">
                  <div className="truncate text-sm">{t.title}</div>
                  <div className="truncate text-xs text-white/50">{t.artist}</div>
                </div>
              </button>
              <button onClick={() => removeAt(i)} aria-label="Remover da fila" className="rounded p-1 opacity-0 hover:bg-white/10 group-hover:opacity-100"><Icon name="close" size={16} /></button>
            </div>
          )
        })}
        {!queue.slice(index + 1).length && <div className="px-2 py-4 text-sm text-white/40">Nada na fila. Toque uma música para o YouTube Music sugerir as próximas.</div>}
      </div>
    </aside>
  )
}

function Cover({ src }: { src: string }) {
  return <div className="h-10 w-10 shrink-0 overflow-hidden rounded bg-white/5">{src && <img src={src} alt="" className="h-full w-full object-cover" />}</div>
}
function Row({ t, active }: { t: any; active?: boolean }) {
  return (
    <div className="flex items-center gap-2 rounded-md px-2 py-1.5">
      <Cover src={t.cover} />
      <div className="min-w-0">
        <div className={'truncate text-sm ' + (active ? 'text-accent' : '')}>{t.title}</div>
        <div className="truncate text-xs text-white/50">{t.artist}</div>
      </div>
    </div>
  )
}
