// Builds src/content/generated/hadiths.json from the raw source files.
//
// Rule of this tool: hadith wording is never typed by hand. Every word in the output is sliced
// from the source file. The only edits are typographic (listed in NORMALIZATIONS below), and the
// result is checked word by word against the source and against a second dataset.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { vocalize, bare } from './vocalize.mjs'

const root = new URL('../', import.meta.url)
const rawDir = new URL('data-src/raw/', root)
const A = JSON.parse(readFileSync(new URL('fawazahmed0-ara-nawawi.json', rawDir), 'utf8')).hadiths
const B = JSON.parse(readFileSync(new URL('hadith-json-nawawi40.json', rawDir), 'utf8')).hadiths

const NORMALIZATIONS = [
  'إكمال التشكيل كلمةً بكلمة دون تغيير أي حرف: دمج آلي مع مرجع مشكول، وحسم مواضع الخلاف من طبعة «متون طالب العلم» المطبوعة (القرارات في data-src/vocalization-overrides.json)',
  'إخراج الزيادات التحريرية الموضوعة بين معقوفين من متن الحديث إلى حقل الملاحظات',
  'استبدال عبارة الصلاة على النبي المكتوبة حروفًا بالرمز ﷺ',
  'حذف وسوم HTML ‏(<br>) ومحارف الاتجاه غير المرئية',
  'حذف علامات التنصيص المستقيمة غير المتسقة في المصدر',
  'نقل أرقام العزو التحريرية الموضوعة بين معقوفين داخل المتن إلى حقل المراجع',
  'توحيد المسافات قبل علامات الترقيم',
  'حذف التخريج المكرر بين معقوفين عند تكراره في المصدر (الحديثان ١٣ و٢٧)',
]

const DIAC = /[ً-ْٰـۖ-ۭ]/g
const BIDI = /[‎‏‪-‮⁦-⁩﻿]/g
const SALAWAT_RE = /صلى الله عليه و ?سلم/g
/** Letters only, diacritics removed, alef/ya/ta forms unified: used to find anchors. */
const plain = (s) => s.replace(DIAC, '').replace(/[^ء-يﷺ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
/** Words with diacritics kept and punctuation removed: used for integrity checks. */
const strictWords = (s) => s.replace(/\[[^\]]*\]/g, ' ').replace(/["«»()\[\].,:؛،\-–—!?؟*\/]/g, ' ').replace(/(^|\s)[ً-ْ]+/g, ' ').replace(/(^|\s)وَ\s+(?=\S)/g, '$1وَ').split(/\s+/).filter(Boolean)
const pre = (s) => s.replace(/<br\s*\/?>/gi, ' ').replace(BIDI, '').replace(SALAWAT_RE, 'ﷺ').replace(/\s+/g, ' ').trim()

// Part boundaries per hadith: [kind, first words of the part]. Anchors are matched without
// diacritics, in order, so they locate a position in the source text and add no wording.
// kinds: isnad (سند/راوٍ), matn (نص الحديث), takhrij (التخريج), athar (قول الصحابي)
const M = (matn, takhrij) => [['matn', matn], ['takhrij', takhrij]]
const MARKS = {
  1: M('إنما الأعمال', 'رواه إماما'),
  2: M('بينما نحن', 'رواه مسلم'),
  3: M('بني الإسلام', 'رواه البخاري'),
  4: M('إن أحدكم يجمع', 'رواه البخاري'),
  5: [['matn', 'من أحدث'], ['takhrij', 'رواه البخاري'], ['isnad', 'وفي رواية لمسلم'], ['matn2', 'من عمل عملا']],
  6: M('إن الحلال', 'رواه البخاري'),
  7: M('الدين النصيحة', 'رواه مسلم'),
  8: M('أمرت أن', 'رواه البخاري'),
  9: M('ما نهيتكم', 'رواه البخاري'),
  10: M('إن الله طيب', 'رواه مسلم'),
  11: M('دع ما', 'رواه الترمذي'),
  12: M('من حسن', 'حديث حسن'),
  13: M('لا يؤمن أحدكم', 'رواه البخاري'),
  14: M('لا يحل', 'رواه البخاري'),
  15: M('من كان يؤمن', 'رواه البخاري'),
  16: M('أن رجلا', 'رواه البخاري'),
  17: M('إن الله كتب', 'رواه مسلم'),
  18: M('اتق الله', 'رواه الترمذي'),
  19: [['matn', 'كنت خلف'], ['takhrij', 'رواه الترمذي'], ['isnad', 'وفي رواية غير'], ['matn2', 'احفظ الله تجده أمامك']],
  20: M('إن مما', 'رواه البخاري'),
  21: M('قلت يا رسول', 'رواه مسلم'),
  22: M('أن رجلا سأل', 'رواه مسلم'),
  23: M('الطهور شطر', 'رواه مسلم'),
  24: M('يا عبادي إني حرمت', 'رواه مسلم'),
  25: M('أن ناسا', 'رواه مسلم'),
  26: M('كل سلامى', 'رواه البخاري'),
  27: [['matn', 'البر حسن'], ['takhrij', 'رواه مسلم'], ['isnad', 'وعن وابصة'], ['matn', 'أتيت رسول'], ['takhrij', 'حديث حسن رويناه']],
  28: M('وعظنا رسول', 'رواه أبو داود'),
  29: M('قلت يا رسول', 'رواه الترمذي'),
  30: M('إن الله تعالى فرض', 'حديث حسن'),
  31: M('جاء رجل', 'حديث حسن'),
  32: M('لا ضرر', 'حديث حسن'),
  33: M('لو يعطى', 'حديث حسن'),
  34: M('من رأى', 'رواه مسلم'),
  35: M('لا تحاسدوا', 'رواه مسلم'),
  36: M('من نفس', 'رواه مسلم'),
  37: M('إن الله كتب الحسنات', 'رواه البخاري'),
  38: M('إن الله تعالى قال', 'رواه البخاري'),
  39: M('إن الله تجاوز', 'حديث حسن'),
  40: [['matn', 'أخذ رسول'], ['athar', 'وكان ابن عمر'], ['takhrij', 'رواه البخاري']],
  41: M('لا يؤمن أحدكم', 'حديث حسن صحيح'),
  42: M('قال الله تعالى', 'رواه الترمذي'),
}
// Explicit learning sessions for the long Hadith of Jibril (first words of each session).
const SESSION_ANCHORS = {
  2: ['بينما نحن', 'وقال يا محمد أخبرني عن الإسلام', 'قال فأخبرني عن الإيمان', 'قال فأخبرني عن الإحسان', 'قال فأخبرني عن الساعة', 'ثم انطلق'],
}
const SESSION_TITLES = {
  2: ['قدوم السائل', 'الإسلام', 'الإيمان', 'الإحسان', 'الساعة وأماراتها', 'من السائل؟'],
}

const BOOKS = [
  ['البخاري', 'البخاري'], ['مسلم', 'مسلم'], ['الترمذي', 'الترمذي'], ['النسائي', 'النسائي'], ['ابنماجه', 'ابن ماجه'],
  ['ابوداود', 'أبو داود'], ['احمد', 'أحمد'], ['الدارمي', 'الدارمي'], ['الدارقطني', 'الدارقطني'], ['البيهقي', 'البيهقي'], ['مالك', 'مالك'],
]

function findSeq(tokens, anchor, from) {
  const want = anchor.split(/\s+/).map(plain).filter(Boolean)
  const idx = [] // indexes of tokens that carry letters
  tokens.forEach((t, i) => { if (plain(t)) idx.push(i) })
  for (let k = 0; k < idx.length; k++) {
    if (idx[k] < from) continue
    let ok = true
    for (let j = 0; j < want.length; j++) if (k + j >= idx.length || plain(tokens[idx[k + j]]) !== want[j]) { ok = false; break }
    if (ok) return idx[k]
  }
  return -1
}

function tidy(s) {
  return s
    .replace(/"/g, '')
    .replace(/(^|\s)[ً-ْ]+/g, '$1') // orphan diacritics left by removed quotes
    .replace(/(^|\s)وَ\s+(?=\S)/g, '$1وَ') // «وَ حَفَّتهُمُ» → «وَحَفَّتهُمُ» (spacing typo in source)
    .replace(/\s+([.،؛:؟!])/g, '$1')
    .replace(/،(?=[^\s)])/g, '، ')
    .replace(/([؟!])\./g, '$1')
    .replace(/\[\s+/g, '[').replace(/\s+\]/g, ']')
    .replace(/\s+/g, ' ')
    .trim()
}

function cleanBody(s, refs) {
  // Bracketed insertions are the dataset editor's: reference numbers, and in hadith 14 an addition
  // from another narration that neither printed edition consulted has in the text. They are kept
  // as notes, outside the hadith wording.
  s = s.replace(/[،,]?\s*\[([^\]]*)\]/g, (m, inner) => { refs.push(inner.replace(/\s+/g, ' ').trim()); return m.trim().startsWith('،') ? '،' : ' ' })
  return tidy(s).replace(/^[.،]\s*/, '')
}

function cleanTakhrij(s) {
  const firstBr = s.search(/\[\s*رَوَاهُ/)
  if (firstBr > 0 && plain(s.slice(0, firstBr)).includes('رواه')) s = s.slice(0, firstBr) // duplicated citation
  s = s.replace(/\[([^\]]*)\]/g, (m, inner) => {
    const t = inner.replace(/"/g, ' ').replace(/\s+/g, ' ').trim()
    const p = plain(t)
    if (/\d/.test(t)) return `(${t.replace(/رقم:\s*/, 'رقم: ')})`
    if (p === 'رقم' || p === '') return ''
    if (p.startsWith('رواه') || p.startsWith('و')) return t
    return `(${t})`
  })
  return tidy(s).replace(/\s+\)/g, ')').replace(/\(\s+/g, '(').replace(/،\s*$/, '').replace(/^[.،]\s*/, '').replace(/\.$/, '')
}

function segment(words, min = 3, max = 9) {
  // words: tokens of one part. Returns arrays of token ranges [start, end).
  // Breaks only at punctuation; a clause that is still too long is split at a natural joint.
  const out = []
  let start = 0
  const isBreak = (w) => /[،.؛:؟!]$/.test(w)
  for (let i = 0; i < words.length; i++) {
    if (isBreak(words[i]) && i - start + 1 >= min) { out.push([start, i + 1]); start = i + 1 }
  }
  if (start < words.length) out.push([start, words.length])
  for (let i = out.length - 1; i > 0; i--) {
    const len = out[i][1] - out[i][0], prev = out[i - 1][1] - out[i - 1][0]
    if (len < min && prev + len <= max + 2) { out[i - 1][1] = out[i][1]; out.splice(i, 1) }
  }
  const joint = (w) => { const p = plain(w); return (p.startsWith('ف') && p.length > 3) || ['او', 'ثم', 'حتي', 'الا', 'لكن'].includes(p) ? 2 : p.startsWith('و') && p.length > 3 ? 1 : 0 }
  const split = ([s, e]) => {
    if (e - s <= max + 2) return [[s, e]]
    const mid = (s + e) / 2
    let best = Math.round(mid), bestScore = -Infinity
    for (let i = s + min; i <= e - min; i++) {
      const j = joint(words[i]); if (!j) continue
      const score = j * 2 - Math.abs(i - mid) + (i > mid ? 0.1 : 0)
      if (score > bestScore) { bestScore = score; best = i }
    }
    return [...split([s, best]), ...split([best, e])]
  }
  return out.flatMap(split)
}

const bWords = (n) => strictWords(pre(B.find((h) => h.idInBook === n).arabic))
const containsRun = (hay, needle) => {
  outer: for (let i = 0; i + needle.length <= hay.length; i++) { for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer; return true }
  return false
}

const hadiths = []
const report = []
const vocReport = []
for (let n = 1; n <= 42; n++) {
  const src = pre(A.find((h) => h.hadithnumber === n).text)
  const tokens = src.split(' ')
  const marks = [['isnad', null, 0]]
  let from = 0
  for (const [kind, anchor] of MARKS[n]) {
    const at = findSeq(tokens, anchor, from)
    if (at < 0) throw new Error(`Hadith ${n}: anchor not found: ${anchor}`)
    marks.push([kind, anchor, at]); from = at + 1
  }
  const refs = []
  const parts = marks.map(([kind, , at], i) => {
    const end = i + 1 < marks.length ? marks[i + 1][2] : tokens.length
    const rawPart = tokens.slice(at, end).join(' ')
    const secondary = kind === 'matn2' || kind === 'athar' || (kind === 'isnad' && i > 0 && MARKS[n][i]?.[0] === 'matn2')
    const k = kind === 'matn2' ? 'matn' : kind
    const text = k === 'takhrij' ? cleanTakhrij(rawPart) : cleanBody(rawPart, refs)
    return { kind: k, text, ...(secondary ? { secondary: true } : {}), _raw: rawPart }
  })
  // Vocalization: complete the marks word by word. Letters must come out untouched.
  const voc = vocalize(n, parts.map((p) => p.text))
  parts.forEach((p, i) => {
    if (bare(voc.texts[i]) !== bare(p.text)) throw new Error(`Hadith ${n}: vocalization changed letters in part ${i}`)
    p.base = p.text
    p.text = voc.texts[i]
  })
  vocReport.push({ n, ...voc.report })
  // Integrity 1: wording of every non-citation part equals the source words exactly.
  // Integrity 2: the same words appear as a contiguous run in the second dataset.
  const bw = bWords(n)
  let exact = true, cross = true
  for (const p of parts) {
    if (p.kind === 'takhrij') continue
    const got = strictWords(p.text).map(bare), want = strictWords(p._raw).map(bare)
    if (got.join(' ') !== want.join(' ')) { exact = false; report.push(`H${n} ${p.kind}: words changed`) }
    if (!containsRun(bw.map(bare), strictWords(p.text.replace(/\[[^\]]*\]/g, ' ')).map(bare))) { cross = false; report.push(`H${n} ${p.kind}: not matched in second source`) }
  }
  // Citation parts: every output word must come from the source citation.
  for (const p of parts.filter((x) => x.kind === 'takhrij')) {
    const srcSet = new Set(strictWords(p._raw.replace(/[\[\]]/g, ' ')).map(bare))
    for (const w of strictWords(p.text).map(bare)) if (!srcSet.has(w) && !/\d/.test(w)) { exact = false; report.push(`H${n} takhrij: unexpected word ${w}`) }
  }
  // Segments and sessions
  const segments = []
  const forcedSessions = [] // [title, firstSegmentIndex]
  let firstMatnDone = false
  parts.forEach((p, pi) => {
    const words = p.text.split(' ')
    const isMainMatn = p.kind === 'matn' && !p.secondary
    let cuts = [0]
    if (isMainMatn && !firstMatnDone && SESSION_ANCHORS[n]) {
      let fromW = 0
      cuts = SESSION_ANCHORS[n].map((a) => {
        const at = findSeq(words, a, fromW)
        if (at < 0) throw new Error(`Hadith ${n}: session anchor not found: ${a}`)
        fromW = at + 1
        return at
      })
      if (cuts[0] !== 0) throw new Error(`Hadith ${n}: first session must start the matn`)
    }
    if (isMainMatn) firstMatnDone = true
    cuts.forEach((c, ci) => {
      const end = ci + 1 < cuts.length ? cuts[ci + 1] : words.length
      const chunk = words.slice(c, end)
      const ranges = p.kind === 'takhrij' || p.kind === 'isnad' ? segment(chunk, 4, 12) : segment(chunk)
      if (cuts.length > 1) forcedSessions.push([SESSION_TITLES[n][ci], segments.length])
      for (const [s, e] of ranges) segments.push({ part: pi, kind: p.kind, secondary: !!p.secondary, text: chunk.slice(s, e).join(' '), words: e - s })
    })
  })
  const mainIdx = segments.map((s, i) => (s.kind === 'matn' && !s.secondary ? i : -1)).filter((i) => i >= 0)
  let sessions = []
  if (forcedSessions.length) {
    sessions = forcedSessions.map(([title, s], k) => ({ title, segments: mainIdx.filter((i) => i >= s && (k + 1 >= forcedSessions.length || i < forcedSessions[k + 1][1])) }))
  } else {
    const k = mainIdx.length <= 7 ? 1 : Math.ceil(mainIdx.length / 5)
    let at = 0
    for (let i = 0; i < k; i++) { const size = Math.floor(mainIdx.length / k) + (i < mainIdx.length % k ? 1 : 0); sessions.push({ title: null, segments: mainIdx.slice(at, at + size) }); at += size }
  }
  const takhrijPlain = plain(parts.filter((p) => p.kind === 'takhrij').map((p) => p.text).join(' ') + (n === 5 ? ' مسلم' : ''))
  const mainWords = mainIdx.reduce((a, i) => a + segments[i].words, 0)
  hadiths.push({
    number: n,
    parts: parts.map(({ _raw, base, ...p }) => p),
    segments,
    sessions,
    mainWordCount: mainWords,
    books: BOOKS.filter(([k]) => takhrijPlain.includes(k)).map(([, v]) => v),
    editorialRefs: refs,
    verification: { wordsMatchSource: exact, crossCheckedSecondSource: cross, scholarReviewed: false },
  })
}

const out = {
  meta: {
    collection: 'الأربعون النووية',
    author: 'الإمام يحيى بن شرف النووي',
    generatedBy: 'tools/build-content.mjs',
    sources: [
      { id: 'fawazahmed0/hadith-api', file: 'data-src/raw/fawazahmed0-ara-nawawi.json', url: 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-nawawi.json', role: 'النص المعتمد في النموذج' },
      { id: 'vocalization-reference', file: 'data-src/raw/vocalized/nadyelkot-matn.html', url: 'https://dr-nadyelkot.com/', role: 'مرجع رقمي مشكول لإكمال التشكيل آليًا عند توافق الحروف وعدم التعارض' },
      { id: 'alqasim-mutoon', file: 'data-src/raw/alqasim/0200Mutoon.pdf', url: 'https://files.a-alqasim.com/books/mutoon/0200Mutoon.pdf', role: 'الطبعة المطبوعة المضبوطة «متون طالب العلم» (تحقيق د. عبد المحسن القاسم): حُسمت بها مواضع الخلاف في الضبط' },
      { id: 'AhmedBaset/hadith-json', file: 'data-src/raw/hadith-json-nawawi40.json', url: 'https://raw.githubusercontent.com/AhmedBaset/hadith-json/main/db/by_book/forties/nawawi40.json', role: 'مصدر ثانٍ للمطابقة' },
    ],
    edition: 'نص رقمي متداول (أصله sunnah.com) — لم يُطابق بعد على طبعة ورقية محققة',
    scholarReviewStatus: 'pending',
    normalizations: NORMALIZATIONS,
  },
  hadiths,
}
mkdirSync(new URL('src/content/generated/', root), { recursive: true })
writeFileSync(new URL('src/content/generated/hadiths.json', root), JSON.stringify(out, null, 1))

const ok = hadiths.filter((h) => h.verification.wordsMatchSource && h.verification.crossCheckedSecondSource).length
console.log(`wrote 42 hadiths · integrity ok: ${ok}/42`)
const vc = vocReport.reduce((a, r) => ({ merged: a.merged + r.merged, conflicts: a.conflicts + r.conflicts.length, open: a.open + r.open.length }), { merged: 0, conflicts: 0, open: 0 })
console.log(`vocalization: ${vc.merged} words completed from the reference · ${vc.conflicts} contradictions kept as base · ${vc.open} words still open`)
writeFileSync(new URL('data-src/vocalization-report.json', root), JSON.stringify(vocReport, null, 1))
if (report.length) console.log(report.join('\n'))
if (process.argv[2] === 'show') for (const h of hadiths) { console.log(`\n## ${h.number} [${h.books.join('، ')}] words=${h.mainWordCount} sessions=${h.sessions.map((s) => s.segments.length).join('+')} refs=${JSON.stringify(h.editorialRefs)}`); for (const p of h.parts) console.log(` ${p.kind}${p.secondary ? '*' : ''}: ${p.text}`) }
if (process.argv[2] === 'segs') for (const h of hadiths.filter((x) => process.argv.slice(3).includes(String(x.number)))) { console.log(`\n## ${h.number}`); h.sessions.forEach((s, i) => { console.log(` session ${i + 1} ${s.title ?? ''}`); s.segments.forEach((si) => console.log(`   - ${h.segments[si].text}`)) }) }
