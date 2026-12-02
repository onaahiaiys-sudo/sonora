export type Track = {
  type?: 'track'
  id: string
  videoId: string
  provider: 'ytmusic' | 'local'
  path?: string
  title: string
  artist: string
  artistId?: string
  album?: string
  albumId?: string
  cover: string
  duration: number
  explicit?: boolean
}
export type Collection = { type: 'playlist' | 'album' | 'artist'; id: string; title: string; subtitle: string; cover: string }
export type Item = Track | Collection
export type Shelf = { title: string; items: Item[] }
export type Eq = { on: boolean; preset: string; gains: number[]; mono: boolean; normalize: boolean; level: 'low' | 'normal' | 'high' }
export type Playlist = { id: string; name: string; description?: string; tracks: Track[]; ytId?: string }
export type ArtistData = { id: string; name: string; cover: string; subtitle: string; channelId: string; sections: Shelf[] }
export type SearchResult = { tracks: Track[]; videos: Track[]; collections: Collection[]; artists: Collection[] }
export type Stats = { plays: number; seconds: number; tracks: Record<string, { t: Track; n: number }>; artists: Record<string, number> }
export type Page =
  | { name: 'home' } | { name: 'explore' } | { name: 'library' } | { name: 'local' } | { name: 'liked' } | { name: 'stats' } | { name: 'settings' }
  | { name: 'search'; q?: string }
  | { name: 'artist'; id: string }
  | { name: 'playlist'; id: string }
  | { name: 'collection'; kind: 'playlist' | 'album'; id: string }
export type Lyrics = { synced: string | null; plain: string | null; source: string | null }
export type UpdateInfo = { current: string; latest: string; newer: boolean; url: string }
