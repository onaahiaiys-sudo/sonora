import { useStore } from '../store'
import { LyricsPanel } from './LyricsPanel'
import { Icon } from './Icon'
import { ArtistLink } from './ArtistLink'

export function NowPlaying() {
  const open = useStore((s) => s.nowOpen)
  const t = useStore((s) => s.queue[s.index])
  const videoMode = useStore((s) => s.videoMode)
  const { setNowOpen, setVideoMode } = useStore.getState()
  if (!open || !t) return null

  return (
    <div className="fixed inset-x-0 top-0 bottom-[88px] z-40 overflow-hidden bg-[#0c0c10]">
      {t.cover && <img src={t.cover} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl" />}
      <div className="relative flex h-full flex-col">
        <div className="flex justify-end p-3">
          <button onClick={() => setNowOpen(false)} aria-label="Fechar" className="rounded-full p-2 hover:bg-white/10"><Icon name="down" size={26} /></button>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-2 gap-6 px-8 pb-6">
          <div className="flex flex-col justify-center">
            {videoMode ? (
              <div id="video-slot" className="aspect-video w-full max-h-[55vh]" />
            ) : (
              <div className="mx-auto aspect-square w-full max-w-[420px] overflow-hidden rounded-xl bg-white/5 shadow-2xl">
                {t.cover && <img src={t.cover} alt="" className="h-full w-full object-cover" />}
              </div>
            )}
            <div className="mt-6">
              <div className="text-2xl font-bold">{t.title}</div>
              <ArtistLink name={t.artist} id={t.artistId} className="text-white/60" />
              <div className="mt-4 inline-flex rounded-full bg-white/10 p-1 text-sm">
                <button onClick={() => setVideoMode(false)} className={'rounded-full px-4 py-1 ' + (!videoMode ? 'bg-white text-black' : '')}>Áudio</button>
                <button onClick={() => setVideoMode(true)} className={'rounded-full px-4 py-1 ' + (videoMode ? 'bg-white text-black' : '')}>Vídeo</button>
              </div>
            </div>
          </div>
          <div className="min-h-0 rounded-xl bg-black/20"><LyricsPanel /></div>
        </div>
      </div>
    </div>
  )
}
