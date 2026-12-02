import { useStore } from '../store'

// Clicar no artista abre a página dele (ou busca, se o YouTube não informou o código)
export function ArtistLink({ name, id, className = '' }: { name: string; id?: string; className?: string }) {
  if (!name) return null
  const first = name.split(',')[0].trim()
  return (
    <button onClick={(e) => {
      e.stopPropagation()
      const st = useStore.getState()
      if (id) st.setPage({ name: 'artist', id })
      else st.setPage({ name: 'search', q: first })
    }} className={'block max-w-full truncate text-left hover:text-white hover:underline ' + className}>
      {name}
    </button>
  )
}
