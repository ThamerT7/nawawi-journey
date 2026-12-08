/**
 * «اقرأ لي» — the vocalized wording that is sent to the voice.
 *
 *   node tools/speech-vocalized.mjs split 4     → data-src/speech/todo-N.json (lines not vocalized yet)
 *   node tools/speech-vocalized.mjs merge       → folds data-src/speech/voc-*.json into vocalized.json
 *   node tools/speech-vocalized.mjs check       → letters unchanged, nothing left bare, quotes of hadith fixed
 *   node tools/speech-vocalized.mjs write FILE  → the spoken lines for recording [{id, text}]
 *
 * Rules enforced here: vocalization may add marks only. No letter, digit or punctuation mark of the
 * displayed sentence changes. A quotation of two or more hadith words takes the vetted vocalization
 * from the hadith content, whatever was typed.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadContent } from './speech-lines.mjs'

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data-src/speech')
const read = (f, d) => (existsSync(path.join(dir, f)) ? JSON.parse(readFileSync(path.join(dir, f), 'utf8')) : d)
const MARKS = /[ً-ْٰـ]/g
export const bare = (s) => s.normalize('NFC').replace(MARKS, '')
const lines = read('lines.json', [])
const voc = read('vocalized.json', {})

const cmd = process.argv[2]
if (cmd === 'split') {
  const n = Number(process.argv[3] ?? 4)
  const todo = lines.filter((l) => !voc[l.id]).map(({ id, text }) => ({ id, text }))
  const size = Math.ceil(todo.length / n)
  for (let i = 0; i < n; i++) writeFileSync(path.join(dir, `todo-${i + 1}.json`), JSON.stringify(todo.slice(i * size, (i + 1) * size), null, 1))
  console.log(`${todo.length} lines to vocalize in ${n} files`)
} else if (cmd === 'merge') {
  let added = 0
  for (const f of readdirSync(dir).filter((x) => /^voc-\d+\.json$/.test(x))) {
    for (const [id, text] of Object.entries(read(f, {}))) { voc[id] = text.normalize('NFC').trim(); added++ }
  }
  writeFileSync(path.join(dir, 'vocalized.json'), JSON.stringify(voc, null, 1))
  console.log(`merged ${added} entries · ${Object.keys(voc).length} in vocalized.json`)
} else if (cmd === 'check' || cmd === 'write') {
  const { HADITHS } = await loadContent()
  const strip = (w) => w.replace(/[،.؛:؟!«»"()\[\]]/g, '')
  const words = HADITHS.map((h) => h.segments.flatMap((s) => s.text.split(/\s+/)).map((w) => ({ v: strip(w), b: bare(strip(w)) })).filter((w) => w.b))
  /** a quoted run of hadith words takes the hadith's own vocalization */
  const fixQuotes = (text) => text.replace(/«([^»]+)»/g, (whole, inner) => {
    const q = inner.split(/\s+/).map((w) => bare(strip(w))).filter(Boolean)
    if (q.length < 2) return whole
    for (const ws of words) for (let i = 0; i + q.length <= ws.length; i++) if (q.every((b, k) => ws[i + k].b === b)) {
      // keep the sentence's own punctuation around each word
      const src = inner.split(/\s+/)
      return `«${src.map((w, k) => w.replace(/[ء-يً-ْٰ]+/, ws[i + k].v)).join(' ')}»`
    }
    return whole
  })
  const problems = []
  const out = []
  let quotes = 0
  for (const l of lines) {
    const v = voc[l.id]
    if (!v) { problems.push(`${l.id} missing: ${l.text}`); continue }
    const fixed = fixQuotes(v)
    if (fixed !== v) quotes++
    if (bare(fixed) !== bare(l.text)) { problems.push(`${l.id} letters differ:\n   shown  ${bare(l.text)}\n   voiced ${bare(fixed)}`); continue }
    const naked = fixed.split(/\s+/).filter((w) => /[ء-ي]{2,}/.test(w) && !/[ً-ْ]/.test(w) && !/^(الله|ﷺ)$/.test(strip(w)))
    if (naked.length) problems.push(`${l.id} without marks: ${naked.join(' ')}  ← ${fixed}`)
    out.push({ id: l.id, text: fixed.replace(/ﷺ/g, 'صَلَّى اللهُ عَلَيْهِ وَسَلَّمَ').replace(/[[\]]/g, '') })
  }
  if (cmd === 'write') {
    if (problems.length) { console.error(problems.join('\n')); process.exit(1) }
    writeFileSync(process.argv[3], JSON.stringify(out, null, 1))
  }
  const chars = out.reduce((n, l) => n + l.text.length, 0)
  console.log(problems.join('\n'))
  console.log(`${out.length}/${lines.length} lines ready · ${chars} characters to record · ${quotes} lines took a hadith quotation's vocalization · ${problems.length} problems`)
}
