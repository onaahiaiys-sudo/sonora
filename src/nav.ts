import { useStore } from './store'
import type { Collection, Item, Track } from './types'

// Abre um álbum, playlist ou artista
export function goTo(c: Collection) {
  const st = useStore.getState()
  if (c.type === 'artist') st.setPage({ name: 'artist', id: c.id })
  else st.setPage({ name: 'collection', kind: c.type, id: c.id })
}

// Clique num item de prateleira: toca a faixa (com a prateleira como fila) ou abre a coleção
export function openItem(items: Item[], it: Item) {
  if (it.type === 'track') {
    const tracks = items.filter((x): x is Track => x.type === 'track')
    useStore.getState().playQueue(tracks, tracks.indexOf(it))
  } else goTo(it as Collection)
}

export const ytLink = (t: Track) => `https://music.youtube.com/watch?v=${t.videoId}`
