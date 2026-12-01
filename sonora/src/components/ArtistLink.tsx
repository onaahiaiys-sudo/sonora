import { useStore } from '../store'

// Clicar no artista abre a busca por ele
export function ArtistLink({ name, className = '' }: { name: string; className?: string }) {
  if (!name) return null
  const first = name.split(',')[0].trim()
  return (
    <button onClick={(e) => { e.stopPropagation(); useStore.getState().setPage({ name: 'search', q: first }) }}
      className={'block max-w-full truncate text-left hover:text-white hover:underline ' + className}>
      {name}
    </button>
  )
}
