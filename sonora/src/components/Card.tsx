import type { Item } from '../types'

export function Card({ item, onClick }: { item: Item; onClick: () => void }) {
  const sub = item.type === 'track' ? item.artist : item.subtitle
  const round = item.type === 'artist'
  return (
    <button onClick={onClick} className="w-40 shrink-0 text-left group">
      <div className={'aspect-square w-40 overflow-hidden bg-white/5 ' + (round ? 'rounded-full' : 'rounded-lg')}>
        {item.cover && <img src={item.cover} alt="" loading="lazy" className="h-full w-full object-cover transition group-hover:scale-105" />}
      </div>
      <div className={'mt-2 truncate text-sm font-medium ' + (round ? 'text-center' : '')}>{item.title}</div>
      <div className={'truncate text-xs text-white/50 ' + (round ? 'text-center' : '')}>{sub}</div>
    </button>
  )
}
