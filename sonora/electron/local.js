// Arquivos locais: servidor interno (só 127.0.0.1) + leitura de metadados e capas
const http = require('http')
const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { app, nativeImage } = require('electron')

const PORT = 38212
const AUDIO_EXT = ['mp3', 'flac', 'wav', 'ogg', 'oga', 'opus', 'm4a', 'aac', 'wma', 'webm']
const MIME = {
  '.mp3': 'audio/mpeg', '.flac': 'audio/flac', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.oga': 'audio/ogg',
  '.opus': 'audio/ogg', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.wma': 'audio/x-ms-wma', '.webm': 'audio/webm',
}
const files = new Map() // id -> caminho (só o que o usuário escolheu)
const idOf = (p) => crypto.createHash('sha1').update(p).digest('hex').slice(0, 16)
const coverDir = () => path.join(app.getPath('userData'), 'covers')

function register(paths) { return paths.map((p) => { const id = idOf(p); files.set(id, p); return id }) }

function start() {
  const cors = {
    'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Range',
    'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, Content-Length',
  }
  const srv = http.createServer((req, res) => {
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end() }
    const m = String(req.url).match(/^\/(f|c)\/([0-9a-f]{16})/)
    if (!m) { res.writeHead(404, cors); return res.end() }
    const file = m[1] === 'f' ? files.get(m[2]) : path.join(coverDir(), m[2] + '.jpg')
    if (!file) { res.writeHead(404, cors); return res.end() }
    fs.stat(file, (err, st) => {
      if (err) { res.writeHead(404, cors); return res.end() }
      const type = m[1] === 'c' ? 'image/jpeg' : MIME[path.extname(file).toLowerCase()] || 'application/octet-stream'
      const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range)
      if (range) {
        const s = range[1] ? parseInt(range[1], 10) : 0
        const e = Math.min(range[2] ? parseInt(range[2], 10) : st.size - 1, st.size - 1)
        if (isNaN(s) || s >= st.size) { res.writeHead(416, { ...cors, 'Content-Range': `bytes */${st.size}` }); return res.end() }
        res.writeHead(206, { ...cors, 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${s}-${e}/${st.size}`, 'Content-Length': e - s + 1 })
        fs.createReadStream(file, { start: s, end: e }).on('error', () => res.end()).pipe(res)
      } else {
        res.writeHead(200, { ...cors, 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': st.size })
        fs.createReadStream(file).on('error', () => res.end()).pipe(res)
      }
    })
  })
  srv.on('error', (e) => console.warn('servidor local:', e.message))
  srv.listen(PORT, '127.0.0.1')
}

async function meta(p) {
  const id = idOf(p)
  const base = path.basename(p, path.extname(p))
  let title = base, artist = '', album = '', duration = 0, picture = null
  try {
    const mm = await import('music-metadata')
    const m = await mm.parseFile(p, { duration: true })
    title = m.common.title || title
    artist = m.common.artist || m.common.albumartist || ''
    album = m.common.album || ''
    duration = m.format.duration || 0
    picture = (m.common.picture && m.common.picture[0] && m.common.picture[0].data) || null
  } catch (e) { /* sem tags: usa o nome do arquivo */ }
  if (!artist) {
    const parts = base.split(' - ')
    if (parts.length >= 2) { artist = parts[0].trim(); if (title === base) title = parts.slice(1).join(' - ').trim() }
  }
  let cover = ''
  if (picture) {
    try {
      const img = nativeImage.createFromBuffer(Buffer.from(picture))
      if (!img.isEmpty()) {
        fs.mkdirSync(coverDir(), { recursive: true })
        fs.writeFileSync(path.join(coverDir(), id + '.jpg'), img.resize({ width: 400, quality: 'good' }).toJPEG(85))
        cover = `http://127.0.0.1:${PORT}/c/${id}`
      }
    } catch (e) { /* sem capa */ }
  }
  return { type: 'track', id: 'local:' + id, videoId: 'local:' + id, provider: 'local', path: p, title, artist, album, cover, duration: Math.round(duration) }
}

async function build(paths) {
  register(paths)
  const out = []
  for (let i = 0; i < paths.length; i += 4) out.push(...(await Promise.all(paths.slice(i, i + 4).map(meta))))
  return out
}

async function scan(dir, acc = []) {
  let entries = []
  try { entries = await fs.promises.readdir(dir, { withFileTypes: true }) } catch { return acc }
  for (const e of entries) {
    if (acc.length >= 3000) break
    const full = path.join(dir, e.name)
    if (e.isDirectory()) await scan(full, acc)
    else if (AUDIO_EXT.includes(path.extname(e.name).slice(1).toLowerCase())) acc.push(full)
  }
  return acc
}

module.exports = { start, register, build, scan, AUDIO_EXT }
