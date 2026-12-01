// Serve o app por http://localhost (o player do YouTube não aceita file://)
const http = require('http')
const fs = require('fs')
const path = require('path')

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
  '.woff2': 'font/woff2', '.ico': 'image/x-icon',
}

function startServer(root) {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0])
      if (p === '/') p = '/index.html'
      const file = path.normalize(path.join(root, p))
      if (!file.startsWith(root)) { res.writeHead(403); return res.end() }
      fs.readFile(file, (err, data) => {
        if (err) { res.writeHead(404); return res.end('404') }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' })
        res.end(data)
      })
    })
    let retried = false
    srv.on('error', () => {
      if (retried) return
      retried = true
      srv.listen(0, 'localhost', () => resolve(srv.address().port))
    })
    srv.listen(38211, 'localhost', () => resolve(srv.address().port))
  })
}

module.exports = { startServer }
