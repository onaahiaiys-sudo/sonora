import { useState, type ReactNode } from 'react'

export function Menu({ trigger, children, up = true, align = 'right' }: {
  trigger: (toggle: () => void, open: boolean) => ReactNode
  children: (close: () => void) => ReactNode
  up?: boolean
  align?: 'left' | 'right'
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative">
      {trigger(() => setOpen((o) => !o), open)}
      {open && (
        <>
          <div className="fixed inset-0 z-[70]" onClick={() => setOpen(false)} />
          <div className={'absolute z-[80] min-w-52 rounded-lg border border-white/10 bg-[#1a1a21] p-1 shadow-xl ' +
            (up ? 'bottom-full mb-2 ' : 'top-full mt-1 ') + (align === 'right' ? 'right-0' : 'left-0')}>
            {children(() => setOpen(false))}
          </div>
        </>
      )}
    </div>
  )
}

export function MenuItem({ children, onClick, active }: { children: ReactNode; onClick: () => void; active?: boolean }) {
  return (
    <button onClick={onClick}
      className={'flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm hover:bg-white/10 ' + (active ? 'text-accent' : '')}>
      {children}
    </button>
  )
}
