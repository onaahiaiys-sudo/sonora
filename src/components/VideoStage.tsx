import { useEffect, useRef } from 'react'
import { engine } from '../player/engine'
import { useStore } from '../store'

// Contêiner único dos dois players do YouTube. Fica fora da tela (modo áudio)
// ou é encaixado no espaço #video-slot da tela "Tocando agora" (modo vídeo).
export function VideoStage() {
  const ref = useRef<HTMLDivElement>(null)
  const nowOpen = useStore((s) => s.nowOpen)
  const videoMode = useStore((s) => s.videoMode)
  const show = nowOpen && videoMode

  useEffect(() => { engine.init(ref.current!) }, [])

  useEffect(() => {
    const el = ref.current!
    if (!show) { el.style.cssText = ''; return }
    const slot = document.getElementById('video-slot')
    if (!slot) return
    const apply = () => {
      const r = slot.getBoundingClientRect()
      Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' })
    }
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(slot)
    window.addEventListener('resize', apply)
    return () => { ro.disconnect(); window.removeEventListener('resize', apply); el.style.cssText = '' }
  }, [show])

  return <div ref={ref} className="stage stage-hide" />
}
