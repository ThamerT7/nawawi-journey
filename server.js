// Static server for Railway: serves dist/ with no dependencies and falls back to index.html.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'dist')
const port = process.env.PORT || 8080
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.txt': 'text/plain', '.mp3': 'audio/mpeg' }

http.createServer((req, res) => {
  if (req.url === '/healthz') { res.writeHead(200); return res.end('ok') }
  let p
  try { p = decodeURIComponent(req.url.split('?')[0]) } catch { res.writeHead(400); return res.end() }
  let file = path.normalize(path.join(root, p))
  if (!file.startsWith(root)) { res.writeHead(403); return res.end() }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html')
  const ext = path.extname(file)
  const size = fs.statSync(file).size
  const head = { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : ext === '.mp3' ? 'public, max-age=86400' : 'public, max-age=31536000, immutable', 'Accept-Ranges': 'bytes' }
  // Safari on iPhone only plays audio from servers that answer byte-range requests.
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
    if (start > end || start >= size) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); return res.end() }
    res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 })
    return fs.createReadStream(file, { start, end }).pipe(res)
  }
  res.writeHead(200, { ...head, 'Content-Length': size })
  fs.createReadStream(file).pipe(res)
}).listen(port, () => console.log(`nawawi-journey serving dist on :${port}`))
