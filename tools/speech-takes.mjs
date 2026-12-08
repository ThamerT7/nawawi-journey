/**
 * «اقرأ لي» — files a recording session's downloads under their sentence ids.
 *
 *   node tools/speech-takes.mjs LOG.json DOWNLOADS_DIR FROM_STAMP
 *
 * LOG.json is the session log [{id, t}] in the order the sentences were generated. ElevenLabs names
 * each download by its generation time, so sorting the names gives the same order. FROM_STAMP is the
 * name prefix time of the first file of the session, e.g. 2026-12-05T18_20_04.
 * Nothing is filed unless the two lists have the same length. Each take's length is then compared
 * with its text, to catch a file that landed under the wrong sentence.
 */
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const [logFile, dir, from] = process.argv.slice(2)
const log = JSON.parse(readFileSync(logFile, 'utf8')).sort((a, b) => a.t - b.t)
const stamp = (f) => f.slice('ElevenLabs_'.length, 'ElevenLabs_'.length + 19)
const files = readdirSync(dir).filter((f) => f.startsWith('ElevenLabs_') && f.endsWith('.mp3') && stamp(f) >= from).sort()
if (files.length !== log.length) { console.error(`count differs: ${files.length} files, ${log.length} log entries`); process.exit(1) }

const text = Object.fromEntries(JSON.parse(readFileSync(path.join(root, 'data-src/speech/job.json'), 'utf8')).map((l) => [l.id, l.text]))
const seconds = (f) => Number(/duration: ([\d.]+)/.exec(execFileSync('afinfo', [f]).toString())?.[1] ?? 0)
const letters = (s) => s.replace(/[^ء-ي]/g, '').length
mkdirSync(path.join(root, 'data-src/speech/takes'), { recursive: true })
const rows = []
log.forEach((e, i) => {
  const src = path.join(dir, files[i])
  const dst = e.id.startsWith('hadith-') ? path.join(root, 'data-src/audio/takes', `${e.id.slice(7)}.mp3`) : path.join(root, 'data-src/speech/takes', `${e.id}.mp3`)
  copyFileSync(src, dst)
  const s = seconds(src), n = letters(text[e.id] ?? '')
  // the file's generation time should fall shortly before the moment its download was clicked
  const [d, tm] = stamp(files[i]).split('T')
  const lag = (e.t - Date.parse(`${d}T${tm.replace(/_/g, ':')}Z`)) / 1000
  rows.push({ id: e.id, t: e.t, file: files[i], s, n, rate: n / s, lag })
})
const rates = rows.map((r) => r.rate).sort((a, b) => a - b)
const median = rates[rates.length >> 1]
const odd = rows.filter((r) => r.rate < median * 0.5 || r.rate > median * 1.9 || (r.t > 1e12 && (r.lag < 0 || r.lag > 90)))
console.log(`${rows.length} takes filed · ${(rows.reduce((t, r) => t + r.s, 0) / 60).toFixed(1)} minutes · median ${median.toFixed(1)} letters a second`)
console.log(odd.length ? `${odd.length} to look at:` : 'no take has an unusual length or timing')
for (const r of odd) console.log(`  ${r.id} ${r.s.toFixed(1)}s for ${r.n} letters (lag ${r.lag.toFixed(0)}s) · ${(text[r.id] ?? '').slice(0, 60)}`)
