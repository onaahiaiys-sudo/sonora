import { useEffect } from 'react'
import { useStore } from '../store'
import { ytLink } from '../nav'
import { Icon } from './Icon'

export function ContextMenu() {
  const ctx = useStore((s) => s.ctx)
  const playlists = useStore((s) => s.playlists)
  const liked = useStore((s) => s.liked)

  useEffect(() => {
    if (!ctx) return
    const close = () => useStore.getState().setCtx(null)
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('click', close)
    window.addEventListener('blur', close)
    window.addEventListener('keydown', key)
    document.addEventListener('scroll', close, true)
    return () => {
      window.removeEventListener('click', close); window.removeEventListener('blur', close)
      window.removeEventListener('keydown', key); document.removeEventListener('scroll', close, true)
    }
  }, [ctx])

  if (!ctx) return null
  const t = ctx.track
  const yt = t.provider !== 'local'
  const st = useStore.getState()
  const isLiked = liked.some((x) => x.videoId === t.videoId)
  const artist = t.artist.split(',')[0].trim()

  const Item = ({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) => (
    <button onClick={onClick} className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-white/10">
      <Icon name={icon} size={16} className="shrink-0 text-white/60" /> <span className="truncate">{label}</span>
    </button>
  )

  return (
    <div onClick={(e) => e.stopPropagation()} onContextMenu={(e) => e.preventDefault()}
      style={{ left: Math.max(8, Math.min(ctx.x, window.innerWidth - 270)), top: Math.max(8, Math.min(ctx.y, window.innerHeight - 440)) }}
      className="fixed z-[100] max-h-[430px] w-64 overflow-y-auto rounded-lg border border-white/10 bg-[#1a1a21] p-1 shadow-2xl">
      <Item icon="play" label="Tocar agora" onClick={() => st.playQueue([t], 0)} />
      <Item icon="queue" label="Tocar a seguir" onClick={() => { st.enqueue(t, 'next'); st.showToast('Vai tocar a seguir') }} />
      <Item icon="plus" label="Adicionar à fila" onClick={() => { st.enqueue(t, 'end'); st.showToast('Adicionada à fila') }} />
      {yt && <Item icon="radio" label="Iniciar rádio" onClick={() => st.startRadio(t)} />}
      <div className="my-1 border-t border-white/10" />
      {yt && (t.artistId
        ? <Item icon="person" label={'Ir para ' + artist} onClick={() => st.setPage({ name: 'artist', id: t.artistId! })} />
        : <Item icon="person" label={'Buscar ' + artist} onClick={() => st.setPage({ name: 'search', q: artist })} />)}
      {yt && t.albumId && <Item icon="album" label="Ir para o álbum" onClick={() => st.setPage({ name: 'collection', kind: 'album', id: t.albumId! })} />}
      <Item icon={isLiked ? 'heartFill' : 'heart'} label={isLiked ? 'Remover das curtidas' : 'Curtir'} onClick={() => st.toggleLike(t)} />
      {yt && <Item icon="copy" label="Copiar link" onClick={() => { navigator.clipboard.writeText(ytLink(t)); st.showToast('Link copiado') }} />}
      {playlists.length > 0 && (
        <>
          <div className="my-1 border-t border-white/10" />
          <div className="px-3 pb-1 pt-1 text-xs text-white/40">Adicionar à playlist</div>
          {playlists.map((p) => {
            const has = p.tracks.some((x) => x.videoId === t.videoId)
            return <Item key={p.id} icon={has ? 'check' : 'plus'} label={p.name} onClick={() => st.addToPlaylist(p.id, t)} />
          })}
        </>
      )}
    </div>
  )
}
