import { useEffect } from 'react'
import { useStore } from './store'
import { api } from './api'
import { Sidebar } from './components/Sidebar'
import { PlayerBar } from './components/PlayerBar'
import { QueuePanel } from './components/QueuePanel'
import { NowPlaying } from './components/NowPlaying'
import { VideoStage } from './components/VideoStage'
import { ContextMenu } from './components/ContextMenu'
import { Toast } from './components/Toast'
import { MiniPlayer } from './components/MiniPlayer'
import { Home } from './pages/Home'
import { Explore } from './pages/Explore'
import { Search } from './pages/Search'
import { Library } from './pages/Library'
import { CollectionPage } from './pages/Collection'
import { ArtistPage } from './pages/Artist'
import { PlaylistPage } from './pages/Playlist'
import { Liked } from './pages/Liked'
import { Local } from './pages/Local'
import { Stats } from './pages/Stats'
import { Settings } from './pages/Settings'

export default function App() {
  const page = useStore((s) => s.page)
  const queueOpen = useStore((s) => s.queueOpen)
  const mini = useStore((s) => s.mini)
  const update = useStore((s) => s.update)

  useEffect(() => {
    useStore.getState().boot()
    // avisa se existe versão nova
    api.checkUpdate().then((u) => u.newer && useStore.getState().setUpdate(u)).catch(() => {})
    // comandos da bandeja do sistema
    window.sonora.onMedia((cmd: string) => {
      const st = useStore.getState()
      if (cmd === 'play') st.togglePlay()
      else if (cmd === 'next') st.next()
      else if (cmd === 'prev') st.prev()
    })

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      const typing = (el.tagName === 'INPUT' && (el as HTMLInputElement).type !== 'range') || el.tagName === 'TEXTAREA'
      if (typing) return
      const st = useStore.getState()
      const k = e.key.toLowerCase()
      const handled = () => e.preventDefault()
      if (e.code === 'Space') { handled(); st.togglePlay() }
      else if (k === 'n') st.next()
      else if (k === 'p') st.prev()
      else if (k === 'm') st.toggleMute()
      else if (k === 's') st.toggleShuffle()
      else if (k === 'r') st.cycleRepeat()
      else if (k === 'q') st.toggleQueue()
      else if (k === 'l') { const t = st.queue[st.index]; if (t) st.toggleLike(t) }
      else if (e.key === 'ArrowRight') { handled(); st.seek(Math.min(st.duration, st.position + 5)) }
      else if (e.key === 'ArrowLeft') { handled(); st.seek(Math.max(0, st.position - 5)) }
      else if (e.key === 'ArrowUp') { handled(); st.setVolume(Math.min(100, st.volume + 5)) }
      else if (e.key === 'ArrowDown') { handled(); st.setVolume(Math.max(0, st.volume - 5)) }
    }
    // Depois de clicar com o mouse num botão, tira o foco para o Espaço não acioná-lo de novo
    const onClick = (e: MouseEvent) => { if (e.detail > 0) (e.target as HTMLElement).closest('button')?.blur() }
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick) }
  }, [])

  if (mini) {
    return (<><MiniPlayer /><Toast /><VideoStage /></>)
  }

  return (
    <div className="flex h-screen flex-col">
      {update && (
        <div className="flex items-center justify-center gap-3 bg-accent px-4 py-1.5 text-sm font-medium text-black">
          Nova versão do Sonora disponível (v{update.latest}).
          <button onClick={() => api.openExternal(update.url)} className="rounded-full bg-black/20 px-3 py-0.5 hover:bg-black/30">Baixar</button>
          <button onClick={() => useStore.getState().setUpdate(null)} aria-label="Dispensar" className="px-1 opacity-70 hover:opacity-100">✕</button>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto bg-[#0c0c10]">
          {page.name === 'home' && <Home />}
          {page.name === 'explore' && <Explore />}
          {page.name === 'search' && <Search key={page.q || ''} />}
          {page.name === 'library' && <Library />}
          {page.name === 'local' && <Local />}
          {page.name === 'liked' && <Liked />}
          {page.name === 'stats' && <Stats />}
          {page.name === 'settings' && <Settings />}
          {page.name === 'artist' && <ArtistPage key={page.id} id={page.id} />}
          {page.name === 'playlist' && <PlaylistPage key={page.id} id={page.id} />}
          {page.name === 'collection' && <CollectionPage key={page.id} kind={page.kind} id={page.id} />}
        </main>
        {queueOpen && <QueuePanel />}
      </div>
      <PlayerBar />
      <NowPlaying />
      <VideoStage />
      <ContextMenu />
      <Toast />
    </div>
  )
}
