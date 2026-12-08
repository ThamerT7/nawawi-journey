// Builds the text each hadith recording is made from: narrator line(s) + main hadith text.
// The words come straight from the generated hadith file; nothing is typed by hand.
// For speech only: ﷺ is written out in words (as in the source), and square brackets are dropped
// because the speech model reads [..] as a stage direction.
import { readFileSync, writeFileSync } from 'node:fs'
const root = new URL('../', import.meta.url)
const { hadiths } = JSON.parse(readFileSync(new URL('src/content/generated/hadiths.json', root), 'utf8'))
export const spoken = (t) => t.replace(/ﷺ/g, 'صلى الله عليه وسلم').replace(/[\[\]]/g, '').replace(/\s+/g, ' ').trim()
/** Parts that are read aloud: every narrator line and main text, in order; citations and extra narrations are left out. */
export const readParts = (h) => h.parts.map((p, i) => ({ ...p, index: i })).filter((p) => p.kind !== 'takhrij' && !p.secondary)
export const lines = hadiths.map((h) => ({ id: h.number, text: readParts(h).map((p) => spoken(p.text)).join(' ') }))
if (process.argv[2] === 'write') {
  const out = process.argv[3]
  writeFileSync(out, JSON.stringify(lines))
  console.log(`wrote ${lines.length} lines, ${lines.reduce((a, l) => a + l.text.length, 0)} characters → ${out}`)
}
