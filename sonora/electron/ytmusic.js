// Provedor YouTube Music (youtubei.js). Roda no processo principal.
// O youtubei.js não é API oficial: se o YouTube mudar algo, só este arquivo precisa de conserto.
const store = require('./store')

let yt = null

async function ensure() {
  if (yt) return yt
  const { Innertube } = await import('youtubei.js')
  const cookie = store.getSecret('yt_cookie')
  yt = await Innertube.create({ cookie: cookie || undefined, retrieve_player: false })
  return yt
}
function reset() { yt = null }

// ---------- normalização ----------
const txt = (v) => (v == null ? '' : typeof v === 'string' ? v : v.text ?? '')

function pickThumb(o) {
  const arr = o?.thumbnails ?? o?.thumbnail?.contents ?? (Array.isArray(o?.thumbnail) ? o.thumbnail : null) ?? o?.thumbnail?.thumbnails ?? []
  let u = arr[arr.length - 1]?.url || ''
  if (u.startsWith('//')) u = 'https:' + u
  return u.replace(/=w\d+-h\d+[^&]*$/, '=w544-h544-l90-rj')
}

function toTrack(i) {
  const videoId = i.video_id || i.id || i.endpoint?.payload?.videoId
  if (!videoId) return null
  const artists = (i.artists || i.authors || []).map((a) => a?.name).filter(Boolean)
  if (!artists.length && i.author?.name) artists.push(i.author.name)
  if (!artists.length && typeof i.author === 'string') artists.push(i.author)
  return {
    type: 'track', id: 'ytm:' + videoId, videoId, provider: 'ytmusic',
    title: txt(i.title) || txt(i.name),
    artist: artists.join(', '),
    album: i.album?.name || '',
    cover: pickThumb(i),
    duration: i.duration?.seconds ?? 0,
    explicit: Array.isArray(i.badges) && i.badges.some((b) => /EXPLICIT/i.test(b?.icon_type || b?.icon?.icon_type || '')),
  }
}

function normalize(i) {
  if (!i) return null
  const it = i.item_type || ''
  const cls = i.type || ''
  if (cls === 'PlaylistPanelVideo' || it === 'song' || it === 'video') return toTrack(i)
  if (it === 'album' || it === 'playlist' || it === 'endpoint') {
    const id = i.id || i.endpoint?.payload?.playlistId || i.endpoint?.payload?.browseId
    if (!id) return null
    const sub = txt(i.subtitle) || [i.author?.name, i.year].filter(Boolean).join(' • ')
    return { type: it === 'album' ? 'album' : 'playlist', id, title: txt(i.title), subtitle: sub, cover: pickThumb(i) }
  }
  return null
}

const flat = (list) => {
  const out = []
  for (const x of list || []) {
    if (Array.isArray(x?.contents) && !x.item_type) out.push(...flat(x.contents))
    else out.push(x)
  }
  return out
}

// ---------- API ----------
async function home() {
  const y = await ensure()
  const feed = await y.music.getHomeFeed()
  const shelves = []
  for (const s of feed.sections || []) {
    const items = (s.contents || []).map(normalize).filter(Boolean)
    if (items.length) shelves.push({ title: txt(s.header?.title) || 'Para você', items })
  }
  return shelves
}

async function library() {
  const y = await ensure()
  const out = [{ type: 'playlist', id: 'LM', title: 'Músicas que você curtiu', subtitle: 'YouTube Music', cover: '' }]
  try {
    const lib = await y.music.getLibrary()
    const list = flat(lib.contents || lib.items || lib.sections || [])
    out.push(...list.map(normalize).filter((x) => x && x.type !== 'track'))
  } catch (e) { console.warn('getLibrary falhou:', e.message) }
  if (out.length === 1) {
    try {
      const f = await y.getPlaylists()
      for (const p of f.playlists || []) {
        out.push({ type: 'playlist', id: p.id, title: txt(p.title), subtitle: txt(p.subtitle), cover: pickThumb(p) })
      }
    } catch (e) { console.warn('getPlaylists falhou:', e.message) }
  }
  return out
}

async function collection(kind, id) {
  const y = await ensure()
  const clean = kind === 'playlist' ? String(id).replace(/^VL/, '') : id
  let pl = kind === 'album' ? await y.music.getAlbum(clean) : await y.music.getPlaylist(clean)
  let items = pl.items || pl.contents || []
  if (kind === 'playlist') {
    let pages = 0
    while (pl.has_continuation && pages < 8) {
      pl = await pl.getContinuation()
      items = items.concat(pl.items || [])
      pages++
    }
  }
  const h = pl.header || {}
  const cover = pickThumb(h)
  const author = h.author?.name || txt(h.strapline_text_one) || ''
  const tracks = items.map(normalize).filter((x) => x && x.type === 'track')
  tracks.forEach((t) => { t.cover = t.cover || cover; t.artist = t.artist || author })
  return { title: txt(h.title) || '', subtitle: txt(h.subtitle) || txt(h.second_subtitle) || '', cover, tracks }
}

async function search(q) {
  const y = await ensure()
  const items = (res, key) => flat(res?.[key]?.contents || res?.contents || [])
  const [s, a, p] = await Promise.allSettled([
    y.music.search(q, { type: 'song' }),
    y.music.search(q, { type: 'album' }),
    y.music.search(q, { type: 'playlist' }),
  ])
  const tracks = s.status === 'fulfilled' ? items(s.value, 'songs').map(normalize).filter((x) => x && x.type === 'track') : []
  const collections = []
  if (a.status === 'fulfilled') collections.push(...items(a.value, 'albums').map(normalize).filter((x) => x && x.type === 'album'))
  if (p.status === 'fulfilled') collections.push(...items(p.value, 'playlists').map(normalize).filter((x) => x && x.type === 'playlist'))
  return { tracks, collections }
}

// "Tocar a seguir" / rádio: recomendações do próprio YouTube Music
async function upNext(videoId) {
  const y = await ensure()
  const panel = await y.music.getUpNext(videoId)
  return (panel.contents || []).map(normalize).filter((x) => x && x.type === 'track')
}

async function lyrics(videoId) {
  const y = await ensure()
  const l = await y.music.getLyrics(videoId)
  return l?.description?.text || ''
}

// Sincroniza as curtidas do Sonora com a sua conta do YouTube Music
async function like(videoId, on) {
  const y = await ensure()
  if (on) await y.interact.like(videoId)
  else await y.interact.removeRating(videoId)
}

module.exports = { like, home, library, collection, search, upNext, lyrics, reset }
