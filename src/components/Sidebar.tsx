import { useState } from 'react'
import { useStore } from '../store'
import { Icon } from './Icon'
import type { Page } from '../types'

const NAV: { name: 'home' | 'explore' | 'search' | 'library' | 'local' | 'liked' | 'stats' | 'settings'; label: string; icon: string }[] = [
  { name: 'home', label: 'Início', icon: 'home' },
  { name: 'explore', label: 'Explorar', icon: 'explore' },
  { name: 'search', label: 'Buscar', icon: 'search' },
  { name: 'library', label: 'Biblioteca', icon: 'library' },
  { name: 'local', label: 'Arquivos locais', icon: 'folder' },
  { name: 'liked', label: 'Curtidas', icon: 'heart' },
  { name: 'stats', label: 'Seu resumo', icon: 'chart' },
  { name: 'settings', label: 'Ajustes', icon: 'settings' },
]

export function Sidebar() {
  const page = useStore((s) => s.page)
  const playlists = useStore((s) => s.playlists)
  const setPage = useStore((s) => s.setPage)
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')

  return (
    <nav className="flex w-56 shrink-0 flex-col bg-[#0a0a0d] p-3">
      <div className="px-3 pb-4 pt-2 text-xl font-bold tracking-tight">Sonora</div>
      <div className="flex flex-col gap-1">
        {NAV.map((n) => {
          const on = page.name === n.name || (n.name === 'library' && (page.name === 'collection' || page.name === 'artist'))
          return (
            <button key={n.name} onClick={() => setPage({ name: n.name } as Page)}
              className={'flex items-center gap-3 rounded-md px-3 py-2 text-sm ' + (on ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white')}>
              <Icon name={n.icon} size={20} /> {n.label}
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex items-center justify-between px-3 text-xs uppercase tracking-wide text-white/40">
        <span>Suas playlists</span>
        <button onClick={() => setAdding(!adding)} title="Nova playlist" aria-label="Nova playlist" className="rounded p-1 hover:bg-white/10 hover:text-white"><Icon name="plus" size={16} /></button>
      </div>
      {adding && (
        <form className="px-2 pt-2" onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) return
          const id = useStore.getState().createPlaylist(name)
          setName(''); setAdding(false); setPage({ name: 'playlist', id })
        }}>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onBlur={() => !name && setAdding(false)}
            placeholder="Nome + Enter" className="w-full rounded-md bg-white/10 px-3 py-1.5 text-sm outline-none placeholder:text-white/40" />
        </form>
      )}
      <div className="mt-1 flex-1 overflow-y-auto">
        {playlists.map((p) => (
          <button key={p.id} onClick={() => setPage({ name: 'playlist', id: p.id })}
            className={'block w-full truncate rounded-md px-3 py-1.5 text-left text-sm ' + (page.name === 'playlist' && page.id === p.id ? 'bg-white/10 text-white' : 'text-white/60 hover:text-white')}>
            {p.name}
          </button>
        ))}
        {!playlists.length && !adding && <div className="px-3 py-2 text-xs text-white/30">Crie playlists que misturam o que você quiser.</div>}
      </div>
    </nav>
  )
}
