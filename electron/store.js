// Armazenamento simples em JSON na pasta do usuário + segredos criptografados
const { app, safeStorage } = require('electron')
const fs = require('fs')
const path = require('path')

let file = null
let data = null
let timer = null

function load() {
  if (data) return
  file = path.join(app.getPath('userData'), 'sonora-data.json')
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')) } catch { data = {} }
}
function flush() { if (data) fs.writeFileSync(file, JSON.stringify(data)) }

function get(k, d) { load(); return data[k] ?? d }
function set(k, v) {
  load(); data[k] = v
  clearTimeout(timer); timer = setTimeout(flush, 300)
}

function setSecret(k, v) {
  load(); data.__s = data.__s || {}
  if (v == null) delete data.__s[k]
  else if (safeStorage.isEncryptionAvailable()) data.__s[k] = 'e:' + safeStorage.encryptString(v).toString('base64')
  else data.__s[k] = 'p:' + Buffer.from(v).toString('base64')
  flush()
}
function getSecret(k) {
  load()
  const s = data.__s && data.__s[k]
  if (!s) return null
  try {
    return s.startsWith('e:')
      ? safeStorage.decryptString(Buffer.from(s.slice(2), 'base64'))
      : Buffer.from(s.slice(2), 'base64').toString()
  } catch { return null }
}

app.on('before-quit', flush)
module.exports = { get, set, setSecret, getSecret }
