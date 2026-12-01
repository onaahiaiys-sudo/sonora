// Letras: LRCLIB (sincronizadas, fonte aberta) e, como reserva, o YouTube Music
function clean(s) {
  return String(s || '')
    .replace(/\s*[\(\[][^)\]]*(official|video|audio|lyrics?|visualizer|clipe|ao vivo|live|remaster)[^)\]]*[\)\]]/gi, '')
    .replace(/\s*-\s*topic$/i, '')
    .trim()
}

async function lrclib({ title, artist, album, duration }) {
  const headers = { 'User-Agent': 'SonoraMusic/0.1' }
  const t = clean(title)
  const a = String(artist || '').split(',')[0].trim()
  const p = new URLSearchParams({ track_name: t, artist_name: a })
  if (album) p.set('album_name', album)
  if (duration) p.set('duration', String(Math.round(duration)))
  let r = await fetch('https://lrclib.net/api/get?' + p, { headers })
  if (r.ok) {
    const j = await r.json()
    if (j.syncedLyrics || j.plainLyrics) return { synced: j.syncedLyrics || null, plain: j.plainLyrics || null, source: 'LRCLIB' }
  }
  r = await fetch('https://lrclib.net/api/search?' + new URLSearchParams({ track_name: t, artist_name: a }), { headers })
  if (r.ok) {
    const arr = await r.json()
    const pick = arr.find((x) => x.syncedLyrics) || arr.find((x) => x.plainLyrics)
    if (pick) return { synced: pick.syncedLyrics || null, plain: pick.plainLyrics || null, source: 'LRCLIB' }
  }
  return null
}

async function get(q, yt) {
  try { const r = await lrclib(q); if (r) return r } catch (e) { console.warn('lrclib', e.message) }
  try {
    const plain = await yt.lyrics(q.videoId)
    if (plain) return { synced: null, plain, source: 'YouTube Music' }
  } catch (e) { console.warn('yt lyrics', e.message) }
  return { synced: null, plain: null, source: null }
}

module.exports = { get }
