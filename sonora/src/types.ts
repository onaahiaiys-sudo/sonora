export type Track = {
  type?: 'track'
  id: string
  videoId: string
  provider: 'ytmusic'
  title: string
  artist: string
  album?: string
  cover: string
  duration: number
  explicit?: boolean
}
export type Collection = { type: 'playlist' | 'album'; id: string; title: string; subtitle: string; cover: string }
export type Item = Track | Collection
export type Shelf = { title: string; items: Item[] }
export type Playlist = { id: string; name: string; tracks: Track[] }
export type Page =
  | { name: 'home' } | { name: 'library' } | { name: 'liked' } | { name: 'settings' }
  | { name: 'search'; q?: string }
  | { name: 'playlist'; id: string }
  | { name: 'collection'; kind: 'playlist' | 'album'; id: string }
export type Lyrics = { synced: string | null; plain: string | null; source: string | null }
