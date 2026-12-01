import { useStore } from '../store'

export function Toast() {
  const msg = useStore((s) => s.toast)
  if (!msg) return null
  return (
    <div role="status" className="pointer-events-none fixed bottom-[104px] left-1/2 z-[90] -translate-x-1/2 rounded-full bg-white px-5 py-2 text-sm font-medium text-black shadow-xl">
      {msg}
    </div>
  )
}
