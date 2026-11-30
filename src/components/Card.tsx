import type { Item } from '../types'

export function Card({ item, onClick }: { item: Item; onClick: () => void }) {
  const sub = item.type === 'track' ? item.artist : item.subtitle
  return (
    <button onClick={onClick} className="w-40 shrink-0 text-left group">
      <div className="aspect-square w-40 rounded-lg bg-white/5 overflow-hidden">
        {item.cover && <img src={item.cover} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />}
      </div>
      <div className="mt-2 truncate text-sm font-medium">{item.title}</div>
      <div className="truncate text-xs text-white/50">{sub}</div>
    </button>
  )
}
