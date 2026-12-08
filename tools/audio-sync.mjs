// Keeps the recordings out of the deploy upload.
//
// The 686 recordings in public/audio weigh about 74 MB, and `railway up` gives up when the upload takes
// longer than about 90 seconds. So the upload leaves them out (.railwayignore), and the build on the server
// runs this script, which copies every recording listed in audio-manifest.json from the site that is
// already live. Each file is checked against the size and SHA-1 in the manifest; anything missing or
// different fails the build, and the previous deployment stays live.
//
//   node tools/audio-sync.mjs manifest   write audio-manifest.json from public/audio (after new recordings)
//   node tools/audio-sync.mjs            fetch what is missing in public/audio (runs before every build)
//
// New or changed recordings are not on the live site yet. To publish them, upload once with the
// `public/audio` line removed from .railwayignore, on a connection fast enough for the full upload.
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const audioDir = join(root, 'public', 'audio')
const manifestPath = join(root, 'audio-manifest.json')
const ORIGIN = (process.env.AUDIO_ORIGIN || 'https://nawawi-journey-production.up.railway.app').replace(/\/$/, '')
const sha1 = (buf) => createHash('sha1').update(buf).digest('hex')

async function walk(dir) {
  const out = []
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...(await walk(p)))
    else if (e.name.endsWith('.mp3')) out.push(p)
  }
  return out
}

if (process.argv[2] === 'manifest') {
  const files = (await walk(audioDir)).sort()
  const list = []
  for (const f of files) { const buf = await readFile(f); list.push({ path: relative(audioDir, f).split('\\').join('/'), bytes: buf.length, sha1: sha1(buf) }) }
  await writeFile(manifestPath, JSON.stringify({ files: list }, null, 0) + '\n')
  console.log(`audio-manifest.json: ${list.length} recordings, ${(list.reduce((n, f) => n + f.bytes, 0) / 1e6).toFixed(1)} MB`)
  process.exit(0)
}

const { files } = JSON.parse(await readFile(manifestPath, 'utf8'))
const missing = []
for (const f of files) {
  const s = await stat(join(audioDir, f.path)).catch(() => null)
  if (!s || s.size !== f.bytes) missing.push(f)
}
if (!missing.length) { console.log(`audio: all ${files.length} recordings are here`); process.exit(0) }
console.log(`audio: fetching ${missing.length} of ${files.length} recordings from ${ORIGIN}`)

async function fetchOne(f) {
  let last = ''
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(`${ORIGIN}/audio/${f.path}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      // a missing file comes back as the app's HTML page, so the content itself is what is checked
      if (buf.length !== f.bytes || sha1(buf) !== f.sha1) throw new Error(`content differs from the manifest (${buf.length} bytes)`)
      const dest = join(audioDir, f.path)
      await mkdir(dirname(dest), { recursive: true })
      await writeFile(dest, buf)
      return
    } catch (e) { last = e.message; await new Promise((r) => setTimeout(r, 600 * attempt)) }
  }
  throw new Error(`${f.path}: ${last}`)
}

const queue = [...missing]
const failed = []
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let f = queue.shift(); f; f = queue.shift()) await fetchOne(f).catch((e) => failed.push(e.message))
}))
if (failed.length) {
  console.error(`audio: ${failed.length} recordings could not be fetched:\n  ${failed.slice(0, 10).join('\n  ')}`)
  console.error('Upload once with the recordings included (remove `public/audio` from .railwayignore).')
  process.exit(1)
}
console.log(`audio: fetched ${missing.length} recordings`)
