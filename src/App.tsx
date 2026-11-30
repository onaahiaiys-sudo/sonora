import { useEffect } from 'react'
import { useStore } from './store'
import { Sidebar } from './components/Sidebar'
import { PlayerBar } from './components/PlayerBar'
import { QueuePanel } from './components/QueuePanel'
import { NowPlaying } from './components/NowPlaying'
import { VideoStage } from './components/VideoStage'
import { Home } from './pages/Home'
import { Search } from './pages/Search'
import { Library } from './pages/Library'
import { CollectionPage } from './pages/Collection'
import { PlaylistPage } from './pages/Playlist'
import { Liked } from './pages/Liked'
import { Settings } from './pages/Settings'

export default function App() {
  const page = useStore((s) => s.page)
  const queueOpen = useStore((s) => s.queueOpen)

  useEffect(() => {
    useStore.getState().boot()

    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement
      const typing = el.tagName === 'INPUT' && (el as HTMLInputElement).type !== 'range' || el.tagName === 'TEXTAREA'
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
    const onClick = (e: MouseEvent) => {
      if (e.detail > 0) (e.target as HTMLElement).closest('button')?.blur()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick) }
  }, [])

  return (
    <div className="flex h-screen flex-col">
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="min-w-0 flex-1 overflow-y-auto bg-[#0c0c10]">
          {page.name === 'home' && <Home />}
          {page.name === 'search' && <Search key={page.q || ''} />}
          {page.name === 'library' && <Library />}
          {page.name === 'liked' && <Liked />}
          {page.name === 'settings' && <Settings />}
          {page.name === 'playlist' && <PlaylistPage key={page.id} id={page.id} />}
          {page.name === 'collection' && <CollectionPage key={page.id} kind={page.kind} id={page.id} />}
        </main>
        {queueOpen && <QueuePanel />}
      </div>
      <PlayerBar />
      <NowPlaying />
      <VideoStage />
    </div>
  )
}
