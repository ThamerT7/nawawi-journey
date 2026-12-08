// Completes the vocalization (tashkeel) of the hadith text, word by word, without touching a letter.
//
// Our base text (S0) is correctly worded but leaves some endings and a few words unvocalized.
// A fully vocalized reference (S1) is aligned to it word by word. Where both spell a word with the
// same letters and their marks do not contradict each other, the marks are merged. Where they
// contradict, the base is kept and the word is reported for a decision against a printed edition.
// Decisions are recorded in data-src/vocalization-overrides.json and applied last.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const MARK = /[ً-ْٰ]/
const VOWELS = new Set(['ً', 'ٌ', 'ٍ', 'َ', 'ُ', 'ِ', 'ْ'])
const LETTER = /[ء-غف-يٱ]/
const ORDER = ['ّ', 'َ', 'ُ', 'ِ', 'ً', 'ٌ', 'ٍ', 'ْ', 'ٰ']
export const bare = (w) => w.replace(/[ً-ْٰـ]/g, '')
const key = (w) => bare(w).replace(/[^ء-يٱ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي')

/** Splits a word into units: a base character and the marks sitting on it. */
function units(word) {
  const out = []
  for (const ch of word.replace(/ـ/g, '')) {
    if (MARK.test(ch)) { if (out.length) out[out.length - 1].d.add(ch) } else out.push({ ch, d: new Set(), letter: LETTER.test(ch) })
  }
  // An alef after a consonant carries no marks of its own. Older typing puts them there
  // («لاَ», «إِلاَّ», «ـاً»); they belong to the letter before it («لَا», «إِلَّا», «ـًا»).
  for (let i = 1; i < out.length; i++) {
    const u = out[i], p = out[i - 1]
    if (!(u.ch === 'ا' || u.ch === 'ى') || !p.letter || !u.d.size) continue
    const prevHasVowel = [...p.d].some((x) => VOWELS.has(x))
    for (const m of [...u.d]) {
      if (m === '\u0651') { p.d.add(m); u.d.delete(m) }
      else if ((m === '\u064E' || m === '\u064B') && !prevHasVowel) { p.d.add(m); u.d.delete(m) }
      else if (m === '\u064B' && p.d.has('\u064E')) { p.d.delete('\u064E'); p.d.add(m); u.d.delete(m) } // «ـَاً» → «ـًا»
      else if (m === '\u064E' || m === '\u064B') u.d.delete(m) // «بِاَللَّهِ» → «بِاللَّهِ»
    }
  }
  return out
}
const join = (us) => us.map((u) => u.ch + ORDER.filter((m) => u.d.has(m)).join('')).join('')
const vowelsOf = (u) => [...u.d].filter((x) => VOWELS.has(x)).sort().join('')

/**
 * Merges the reference's marks into the base word. Returns null when the two contradict.
 * One contradiction is settled by rule: a word ending in sukun before a word that opens with a
 * connecting alef takes the helping vowel the reference shows (عَنْ الْإِسْلَامِ → عَنِ الْإِسْلَامِ).
 */
function merge(w0, w1, nextStartsWithWasl) {
  const a = units(w0), b = units(w1).filter((u) => u.letter)
  const al = a.filter((u) => u.letter)
  if (al.length !== b.length) return null
  for (let i = 0; i < al.length; i++) {
    const v0 = vowelsOf(al[i]), v1 = vowelsOf(b[i])
    if (!v0 || !v1 || v0 === v1) continue
    const helping = i === al.length - 1 && v0 === '\u0652' && nextStartsWithWasl && ['\u064E', '\u064F', '\u0650'].includes(v1)
    if (!helping) return null
    al[i].d.delete('\u0652')
  }
  al.forEach((u, i) => { for (const m of b[i].d) u.d.add(m) })
  return join(a)
}

const SUN = 'تثدذرزسشصضطظلن'
/**
 * Letters that should carry a mark and do not. Long-vowel letters, the assimilated lam of «ال»
 * and the lams of the name «الله» are unmarked by convention and are not counted.
 */
export function unmarked(word) {
  const us = units(word).filter((u) => u.letter)
  const plain = us.map((u) => u.ch).join('')
  if (!us.length) return 0
  const art = plain.match(/^[وفبكل]?(?:ال|لل)/)
  const artLam = art ? art[0].length - 1 : -1
  let n = 0
  us.forEach((u, i) => {
    if (u.d.size) return
    const prev = us[i - 1], next = us[i + 1]
    if ('اىآٱ'.includes(u.ch)) return
    if (u.ch === 'و' && prev && prev.d.has('\u064F')) return
    if (u.ch === 'ي' && prev && prev.d.has('\u0650')) return
    if (u.ch === 'ء' && i === us.length - 1 && false) return
    if (i === artLam && next && (next.d.has('\u0651') || SUN.includes(next.ch))) return
    if (/الله|لله/.test(plain) && u.ch === 'ل') return
    n++
  })
  return n
}
export const incomplete = (word) => unmarked(word) > 0

function referenceBlocks() {
  const raw = readFileSync(root + 'data-src/raw/vocalized/nadyelkot-matn.html', 'utf8')
  const t = raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&laquo;|&raquo;|&quot;/g, ' ').replace(/&#(\d+);/g, (_, c) => String.fromCodePoint(Number(c))).replace(/\s+/g, ' ')
  const re = /ا ?ل ?حديث (?:ال[ء-ي]+)(?: (?:و ?)?ال[ء-ي]+)?/g
  const heads = [...t.matchAll(re)]
  if (heads.length !== 42) throw new Error(`reference: expected 42 hadith headings, found ${heads.length}`)
  return heads.map((m, i) => t.slice(m.index + m[0].length, i + 1 < heads.length ? heads[i + 1].index : t.length).split(' ').filter((w) => key(w)))
}

function lcs(a, b) {
  const m = a.length, n = b.length
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1))
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const pairs = []
  for (let i = 0, j = 0; i < m && j < n;) { if (a[i] === b[j]) { pairs.push([i, j]); i++; j++ } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++ }
  return pairs
}

const REF = referenceBlocks()
const OVERRIDES_FILE = root + 'data-src/vocalization-overrides.json'
const OVERRIDES = existsSync(OVERRIDES_FILE) ? JSON.parse(readFileSync(OVERRIDES_FILE, 'utf8')).overrides : []

/**
 * @param n hadith number
 * @param texts the text of each part, in order
 * @returns the same texts, vocalized, and a report of every word that was not settled by merging
 */
export function vocalize(n, texts) {
  const words = texts.map((t) => t.split(' '))
  const flat = words.flatMap((ws, pi) => ws.map((w, wi) => ({ pi, wi, w }))).filter((x) => key(x.w))
  const ref = REF[n - 1]
  const pairs = lcs(flat.map((x) => key(x.w)), ref.map(key))
  const report = { merged: 0, conflicts: [], open: [] }
  const matched = new Set()
  for (const [i, j] of pairs) {
    const x = flat[i]
    matched.add(i)
    const nxt = flat[i + 1]
    const out = merge(x.w, ref[j], !!nxt && /^[\u0627\u0671]/.test(bare(nxt.w).replace(/^[^\u0621-\u064A\u0671]+/, '')))
    if (out === null) report.conflicts.push({ part: x.pi, word: x.wi, base: x.w, reference: ref[j] })
    else { if (out !== join(units(x.w))) report.merged++; words[x.pi][x.wi] = out }
  }
  // one spelling convention for every word, matched or not
  words.forEach((ws) => ws.forEach((w, i) => { if (key(w)) ws[i] = join(units(w)) }))
  for (const o of OVERRIDES.filter((o) => o.hadith === n)) {
    const cur = words[o.part]?.[o.word]
    if (cur === undefined || bare(cur) !== bare(o.to) || bare(cur) !== bare(o.from)) throw new Error(`override no longer fits: hadith ${n} part ${o.part} word ${o.word} «${o.from}» → «${o.to}» (found «${cur}»)`)
    words[o.part][o.word] = o.to
  }
  const settled = new Set(OVERRIDES.filter((o) => o.hadith === n).map((o) => `${o.part}:${o.word}`))
  report.conflicts = report.conflicts.filter((c) => !settled.has(`${c.part}:${c.word}`))
  words.forEach((ws, pi) => ws.forEach((w, wi) => { if (incomplete(w) && !settled.has(`${pi}:${wi}`)) report.open.push({ part: pi, word: wi, text: w }) }))
  return { texts: words.map((ws) => ws.join(' ')), report }
}
