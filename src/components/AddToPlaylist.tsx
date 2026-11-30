import { useState } from 'react'
import { useStore } from '../store'
import type { Track } from '../types'
import { Icon } from './Icon'
import { Menu, MenuItem } from './Menu'

export function AddToPlaylist({ track, up = false, size = 18 }: { track: Track; up?: boolean; size?: number }) {
  const playlists = useStore((s) => s.playlists)
  const [name, setName] = useState('')
  const { addToPlaylist, createPlaylist } = useStore.getState()

  return (
    <Menu up={up}
      trigger={(toggle) => (
        <button title="Adicionar à playlist" aria-label="Adicionar à playlist" onClick={toggle} className="rounded p-1.5 hover:bg-white/10">
          <Icon name="plus" size={size} />
        </button>
      )}>
      {(close) => (
        <div className="w-64">
          <div className="px-3 pb-1 pt-2 text-xs text-white/40">Adicionar a…</div>
          <div className="max-h-56 overflow-y-auto">
            {playlists.map((p) => {
              const has = p.tracks.some((t) => t.videoId === track.videoId)
              return (
                <MenuItem key={p.id} active={has} onClick={() => { if (!has) addToPlaylist(p.id, track); close() }}>
                  <span className="truncate">{p.name}</span>
                  <span className="text-xs text-white/40">{has ? 'já está' : p.tracks.length}</span>
                </MenuItem>
              )
            })}
            {!playlists.length && <div className="px-3 py-2 text-sm text-white/40">Você ainda não tem playlists.</div>}
          </div>
          <form className="border-t border-white/10 p-2"
            onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; createPlaylist(name, [track]); setName(''); close() }}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nova playlist + Enter"
              className="w-full rounded-md bg-white/10 px-3 py-2 text-sm outline-none placeholder:text-white/40" />
          </form>
        </div>
      )}
    </Menu>
  )
}
