/**
 * «اقرأ لي» — collects every sentence the child can ask to hear (questions, choices, explanations,
 * stories, feedback, the guide's bubbles) into data-src/speech/lines.json, keyed by a hash of the exact displayed text.
 * Hadith wording is not collected: it has its own recordings.
 *
 *   node tools/speech-lines.mjs          → writes lines.json and prints totals
 */
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export async function loadContent() {
  const out = path.join(root, 'node_modules/.cache/speech/content.mjs')
  mkdirSync(path.dirname(out), { recursive: true })
  await build({ entryPoints: [path.join(root, 'tools/speech-entry.ts')], bundle: true, format: 'esm', platform: 'node', outfile: out, alias: { '@': path.join(root, 'src') }, logLevel: 'silent' })
  return import(pathToFileURL(out).href + `?t=${Date.now()}`)
}

export async function collect() {
  const { HADITHS, WORLDS, STATIC_LINES, guideLines, lineId, speechParts } = await loadContent()
  const lines = new Map()
  const add = (text, where) => {
    if (!text || !/[ء-ي]/.test(text)) return
    for (const t of speechParts(text)) {
      const id = lineId(t)
      if (!lines.has(id)) lines.set(id, { id, text: t.normalize('NFC').trim(), where })
    }
  }
  STATIC_LINES.forEach((t) => add(t, 'ui'))
  guideLines(WORLDS.map((w) => w.name)).forEach((t) => add(t, 'guide'))
  // the guide names the station in his bubble; a title that quotes the hadith is vocalized from it
  HADITHS.forEach((h) => add(h.title, `h${String(h.number).padStart(2, '0')}/title`))
  for (const h of HADITHS) {
    const w = `h${String(h.number).padStart(2, '0')}`
    const e = h.education
    if (e) {
      const d = e.discover
      ;[d.question, d.scenario, d.ask, ...d.answers].forEach((t) => add(t, `${w}/discover`))
      Object.values(e.explanation).flat().forEach((t) => add(t, `${w}/explanation`))
      e.vocabulary.forEach((v) => add(v.meaning, `${w}/vocabulary`))
      ;[...e.values, ...e.objectives].forEach((t) => add(t, `${w}/values`))
      const s = e.story
      s.scenes.forEach((x) => add(x.text, `${w}/story`))
      add(s.decision.prompt, `${w}/story`)
      s.decision.choices.forEach((c) => { add(c.label, `${w}/story`); add(c.outcome, `${w}/story`) })
      add(s.meaning, `${w}/story`); add(s.reflection, `${w}/story`)
      const c = e.challenge
      ;[c.title, c.explanation, c.action, c.withParent, c.reflection].forEach((t) => add(t, `${w}/challenge`))
    }
    for (const q of [...h.meaningQuiz, ...h.applyQuiz]) {
      add(q.prompt, `${w}/quiz`)
      q.options.forEach((o) => { add(o.text, `${w}/quiz`); add(o.feedback, `${w}/quiz`) })
      const right = q.options.find((o) => o.correct)
      if (right) add(right.feedback.replace(/^أحسنت[^!.]*[!.]\s*/, ''), `${w}/quiz`)
    }
  }
  return [...lines.values()]
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lines = await collect()
  writeFileSync(path.join(root, 'data-src/speech/lines.json'), JSON.stringify(lines, null, 1))
  const by = {}
  for (const l of lines) { const k = l.where.split('/')[1] ?? l.where; by[k] = (by[k] ?? 0) + l.text.length }
  const chars = lines.reduce((n, l) => n + l.text.length, 0)
  console.log(`${lines.length} lines · ${chars} characters unvocalized`, by)
}
