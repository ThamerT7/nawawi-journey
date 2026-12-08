// Finds where each memorization segment starts and ends inside a hadith recording.
//
// There is one recording per hadith (narrator line + main text). The speech model pauses at
// punctuation, so segment boundaries are matched to the silences nearest to where each boundary
// is expected by letter count. The result is approximate and is labelled so in the app.
//
//   node tools/audio-align.mjs            align every take in data-src/audio/takes/NN.mp3
//   node tools/audio-align.mjs --probe f  print the silences found in one file
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readParts, spoken } from './audio-lines.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const FRAME = 0.01 // seconds
const letters = (t) => spoken(t).replace(/[^ء-ي]/g, '').length

/** Decodes any audio file to mono 16 kHz samples with macOS afconvert. */
function decode(file) {
  const wav = join(mkdtempSync(join(tmpdir(), 'nj-')), 'a.wav')
  execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@16000', '-c', '1', file, wav])
  const buf = readFileSync(wav)
  let p = 12
  while (buf.toString('ascii', p, p + 4) !== 'data') p += 8 + buf.readUInt32LE(p + 4)
  const n = buf.readUInt32LE(p + 4) / 2
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = buf.readInt16LE(p + 8 + i * 2) / 32768
  return { samples: out, rate: 16000 }
}

function silences({ samples, rate }) {
  const hop = Math.round(rate * FRAME)
  const rms = []
  for (let i = 0; i + hop <= samples.length; i += hop) { let s = 0; for (let j = 0; j < hop; j++) s += samples[i + j] ** 2; rms.push(Math.sqrt(s / hop)) }
  const loud = [...rms].sort((a, b) => a - b)[Math.floor(rms.length * 0.9)]
  const thr = loud * 0.07
  const quiet = rms.map((v) => v < thr)
  const first = quiet.indexOf(false), last = quiet.lastIndexOf(false)
  const runs = []
  for (let i = first; i <= last; i++) {
    if (!quiet[i]) continue
    let j = i; while (j <= last && quiet[j]) j++
    if ((j - i) * FRAME >= 0.12) runs.push({ start: i * FRAME, end: j * FRAME, dur: (j - i) * FRAME })
    i = j
  }
  return { runs, speechStart: first * FRAME, speechEnd: (last + 1) * FRAME, duration: samples.length / rate }
}

/** Matches k expected boundary times to silences (in order). Unmatched boundaries stay null. */
function match(expected, runs, scale) {
  const K = expected.length, M = runs.length
  const SKIP_B = 1.2
  const cost = (j, s) => ((((runs[s].start + runs[s].end) / 2 - expected[j]) / scale) ** 2) - 0.5 * Math.min(runs[s].dur, 0.6) / 0.6
  const f = Array.from({ length: K + 1 }, () => new Float64Array(M + 1).fill(Infinity))
  const back = Array.from({ length: K + 1 }, () => new Int8Array(M + 1))
  for (let s = 0; s <= M; s++) f[0][s] = 0
  for (let j = 1; j <= K; j++) {
    f[j][0] = f[j - 1][0] + SKIP_B; back[j][0] = 1
    for (let s = 1; s <= M; s++) {
      const a = f[j - 1][s - 1] + cost(j - 1, s - 1), b = f[j - 1][s] + SKIP_B, c = f[j][s - 1]
      const m = Math.min(a, b, c)
      f[j][s] = m; back[j][s] = m === a ? 0 : m === b ? 1 : 2
    }
  }
  const picked = new Array(K).fill(null)
  for (let j = K, s = M; j > 0;) { const b = back[j][s]; if (b === 0) { picked[j - 1] = s - 1; j--; s-- } else if (b === 1) j--; else s-- }
  return picked
}

export function align(hadith, file) {
  const audio = silences(decode(file))
  const parts = new Set(readParts(hadith).map((p) => p.index))
  const segs = hadith.segments.map((s, i) => ({ ...s, i })).filter((s) => parts.has(s.part))
  const w = segs.map((s) => letters(s.text) + 2) // +2: every segment ends in a breath
  const total = w.reduce((a, b) => a + b, 0)
  const span = audio.speechEnd - audio.speechStart
  let anchors = [[0, audio.speechStart], [total, audio.speechEnd]] // [letters so far, time]
  let picked = []
  const cum = []; w.reduce((a, b, i) => (cum[i] = a + b), 0)
  for (let pass = 0; pass < 3; pass++) {
    const warp = (c) => { const k = anchors.findIndex((a) => a[0] >= c); const [c0, t0] = anchors[Math.max(0, k - 1)], [c1, t1] = anchors[Math.max(1, k)]; return t0 + ((c - c0) / Math.max(1, c1 - c0)) * (t1 - t0) }
    const expected = cum.slice(0, -1).map(warp)
    picked = match(expected, audio.runs, Math.max(0.35, (span / segs.length) * 0.45))
    anchors = [[0, audio.speechStart], ...picked.map((s, j) => (s === null ? null : [cum[j], (audio.runs[s].start + audio.runs[s].end) / 2])).filter(Boolean), [total, audio.speechEnd]]
    var lastExpected = expected
  }
  const ms = (t) => Math.round(t * 1000)
  const timestamps = segs.map((s, k) => {
    const before = k === 0 ? null : picked[k - 1], after = k === segs.length - 1 ? null : picked[k]
    const start = k === 0 ? Math.max(0, audio.speechStart - 0.08) : before !== null ? audio.runs[before].end - 0.05 : lastExpected[k - 1]
    const end = k === segs.length - 1 ? Math.min(audio.duration, audio.speechEnd + 0.2) : after !== null ? Math.min(audio.runs[after].start + 0.14, audio.runs[after].end - 0.05) : lastExpected[k]
    return { segment: s.i, startMs: ms(start), endMs: ms(Math.max(end, start + 0.2)), ...(k < segs.length - 1 && after === null ? { estimated: true } : {}) }
  })
  return { durationMs: ms(audio.duration), timestamps, silences: audio.runs.length, estimated: timestamps.filter((t) => t.estimated).length }
}

const { hadiths } = JSON.parse(readFileSync(join(root, 'src/content/generated/hadiths.json'), 'utf8'))
if (process.argv[2] === '--probe') {
  const [file, n] = [process.argv[3], Number(process.argv[4] || 16)]
  const r = align(hadiths[n - 1], file)
  console.log(`duration ${r.durationMs} ms · silences ${r.silences} · estimated boundaries ${r.estimated}`)
  for (const t of r.timestamps) console.log(`${String(t.startMs).padStart(6)} → ${String(t.endMs).padStart(6)}${t.estimated ? ' ~' : '  '} ${hadiths[n - 1].segments[t.segment].text}`)
} else {
  const takes = join(root, 'data-src/audio/takes')
  const voice = JSON.parse(readFileSync(join(root, 'data-src/audio/voice.json'), 'utf8'))
  const pub = join(root, 'public/audio/hadith')
  mkdirSync(pub, { recursive: true })
  const tracks = {}
  let est = 0
  for (const f of existsSync(takes) ? readdirSync(takes).filter((x) => /^\d+\.mp3$/.test(x)).sort((a, b) => parseInt(a) - parseInt(b)) : []) {
    const n = parseInt(f)
    const r = align(hadiths[n - 1], join(takes, f))
    copyFileSync(join(takes, f), join(pub, `${String(n).padStart(2, '0')}.mp3`))
    tracks[n] = { file: `audio/hadith/${String(n).padStart(2, '0')}.mp3`, durationMs: r.durationMs, timestamps: r.timestamps }
    est += r.estimated
  }
  writeFileSync(join(root, 'src/content/generated/audio.json'), JSON.stringify({ voice, tracks }, null, 1))
  console.log(`aligned ${Object.keys(tracks).length} recordings · ${est} boundaries estimated without a pause to anchor them`)
}
