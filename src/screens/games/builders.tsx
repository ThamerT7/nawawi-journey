import type { AgeBand, QuizQuestion } from '@/domain/types'
import { HADITHS, scopeSegments, type Hadith } from '@/content'
import { ar, cn, plainAr, shuffle, stripPunct } from '@/lib/util'
import type { ArrangePiece, Pair, QuizRound } from './engines'

/**
 * Builds game rounds from the verified hadith records.
 * Hadith wording is only ever sliced from `hadith.segments`; nothing here types or alters it,
 * and every distractor is a real word or segment of the same hadith.
 */

export interface Unit { text: string; segment: number }
export type Scope = 'main' | 'full'

/** Difficulty by age: fewer and simpler choices for the youngest, more rounds for the oldest. */
export const bandConfig = (band: AgeBand) => ({
  options: band === '6-8' ? 2 : band === '9-11' ? 3 : 4,
  rounds: band === '6-8' ? 2 : band === '9-11' ? 3 : 5,
  arrange: band === '6-8' ? 4 : band === '9-11' ? 5 : 7,
  recall: band === '6-8' ? 3 : band === '9-11' ? 5 : 8,
  pairs: band === '6-8' ? 3 : 5,
  big: band === '6-8',
})

const uniqueBy = <T,>(list: T[], key: (x: T) => string) => { const seen = new Set<string>(); return list.filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true }) }
const blankable = (w: string) => plainAr(w).length >= 3
const trail = (w: string) => w.match(/[،.؛:؟!»)\]]+$/)?.[0] ?? ''

/**
 * Playable pieces of a hadith: its memorization segments, or — for the very short hadiths that
 * have fewer than three segments — small runs of consecutive words.
 */
export function units(h: Hadith, scope: Scope): Unit[] {
  const idx = scopeSegments(h, scope)
  if (idx.length >= 3) return idx.map((i) => ({ text: h.segments[i].text, segment: i }))
  const words = idx.flatMap((i) => h.segments[i].text.split(' ').map((w) => ({ w, segment: i })))
  const size = Math.max(1, Math.floor(words.length / 3))
  const out: Unit[] = []
  for (let i = 0; i < words.length; i += size) out.push({ text: words.slice(i, i + size).map((x) => x.w).join(' '), segment: words[i].segment })
  if (out.length > 3 && out[out.length - 1].text.split(' ').length < size) { const last = out.pop() as Unit; out[out.length - 1].text += ` ${last.text}` }
  return out
}
export const usesWords = (h: Hadith, scope: Scope) => scopeSegments(h, scope).length < 3

/** A contiguous window, so order-based games keep the text's own flow. */
export function windowOf<T>(list: T[], max: number, seed: number): T[] {
  // one piece over the limit is kinder than dropping the opening words of a short hadith
  if (list.length <= max + 1) return list
  const start = Math.abs(seed) % (list.length - max + 1)
  return list.slice(start, start + max)
}

// ───────────────────────── رتّب الحديث
export function arrangePieces(h: Hadith, scope: Scope, band: AgeBand, seed: number): { pieces: ArrangePiece[]; mode: 'segments' | 'words' } {
  const cfg = bandConfig(band)
  if (!usesWords(h, scope)) return { pieces: windowOf(units(h, scope), cfg.arrange, seed), mode: 'segments' }
  const idx = scopeSegments(h, scope)
  const words = idx.flatMap((i) => h.segments[i].text.split(' ').map((w) => ({ text: w, segment: i })))
  // youngest children arrange a few short runs of words rather than single words
  if (band === '6-8' || words.length > 8) {
    const size = Math.ceil(words.length / (band === '6-8' ? 3 : 5))
    const out: ArrangePiece[] = []
    for (let i = 0; i < words.length; i += size) out.push({ text: words.slice(i, i + size).map((x) => x.text).join(' '), segment: words[i].segment })
    return { pieces: out, mode: 'words' }
  }
  return { pieces: words, mode: 'words' }
}

// ───────────────────────── الكلمة المفقودة
function BlankStem({ words, pick, answer, solved, big }: { words: string[]; pick: number; answer: string; solved: boolean; big?: boolean }) {
  return (
    <p className={cn('hadith text-forest', big ? 'text-3xl' : 'text-2xl')} dir="rtl" lang="ar">
      {words.map((w, i) => i !== pick ? <span key={i}>{w} </span> : (
        <span key={i}>
          <span className={cn('mx-0.5 inline-block min-w-16 rounded-xl px-2 text-center align-baseline transition-colors', solved ? 'bg-mint font-bold text-emerald-deep' : 'border-b-4 border-dashed border-sun-deep bg-[#fdf0cc] text-transparent')} aria-label={solved ? answer : 'كلمة ناقصة'}>
            {solved ? answer : 'ـــــ'}
          </span>
          {trail(w)}{' '}
        </span>
      ))}
    </p>
  )
}

export function missingRounds(h: Hadith, scope: Scope, band: AgeBand, count: number, seed: number, prefer: number[] = []): QuizRound[] {
  const cfg = bandConfig(band)
  const idx = scopeSegments(h, scope)
  const bank = uniqueBy(idx.flatMap((i) => h.segments[i].text.split(' ')).map(stripPunct).filter((w) => plainAr(w).length >= 2), plainAr)
  const spots = shuffle(idx.flatMap((i) => h.segments[i].text.split(' ').map((w, k) => ({ segment: i, word: k, w })).filter((x) => blankable(x.w))), seed + 11)
  // segments that slipped before come first, then one blank per segment, then extra blanks
  const order = [...spots.filter((s) => prefer.includes(s.segment)), ...spots.filter((s) => !prefer.includes(s.segment))]
  const chosen: typeof spots = []
  for (const s of order) if (chosen.length < count && !chosen.some((c) => c.segment === s.segment)) chosen.push(s)
  for (const s of order) if (chosen.length < count && !chosen.includes(s)) chosen.push(s)
  chosen.sort((a, b) => a.segment - b.segment || a.word - b.word)

  return chosen.map((spot, r) => {
    const words = h.segments[spot.segment].text.split(' ')
    const answer = stripPunct(spot.w)
    const others = shuffle(bank.filter((w) => plainAr(w) !== plainAr(answer)), seed + r * 7 + 3).slice(0, cfg.options - 1)
    return {
      id: `missing-${h.number}-${spot.segment}-${spot.word}`,
      kicker: 'الكلمة المفقودة',
      prompt: 'اختر الكلمة التي تكمل النص',
      segment: spot.segment,
      hadithOptions: true,
      stem: (solved: boolean) => <BlankStem words={words} pick={spot.word} answer={answer} solved={solved} big={cfg.big} />,
      options: shuffle([
        { text: answer, correct: true, feedback: 'أحسنت! هذه هي الكلمة في موضعها.' },
        ...others.map((w) => ({ text: w, feedback: 'هذه كلمة من الحديث، لكن موضعها ليس هنا. اقرأ ما حولها وحاول مرة أخرى.' })),
      ], seed + r * 5 + 1),
    }
  })
}

// ───────────────────────── أكمل الحديث
export function completeRounds(h: Hadith, scope: Scope, band: AgeBand, count: number, seed: number): QuizRound[] {
  const cfg = bandConfig(band)
  const u = units(h, scope)
  if (u.length < 2) return []
  const starts = shuffle(u.slice(0, -1).map((_, i) => i), seed + 2).slice(0, count).sort((a, b) => a - b)
  return starts.map((i, r) => {
    const others = shuffle(uniqueBy(u.filter((x, k) => k !== i && k !== i + 1 && x.text !== u[i + 1].text && x.text !== u[i].text), (x) => x.text), seed + r * 3).slice(0, cfg.options - 1)
    return {
      id: `complete-${h.number}-${i}`,
      kicker: 'أكمل الحديث',
      prompt: 'اختر ما يأتي بعد هذا المقطع',
      segment: u[i + 1].segment,
      hadithOptions: true,
      stem: () => <p className={cn('hadith text-forest', cfg.big ? 'text-3xl' : 'text-2xl')} dir="rtl" lang="ar">{u[i].text} <span className="text-sun-deep">…</span></p>,
      options: shuffle([
        { text: u[i + 1].text, correct: true, feedback: 'أحسنت! هكذا يتصل النص.' },
        ...others.map((x) => ({ text: x.text, feedback: 'هذا مقطع من الحديث، لكنه لا يأتي هنا. حاول مرة أخرى.' })),
      ], seed + r * 5 + 4),
    }
  })
}

// ───────────────────────── استمع واختر (الوضع البديل)
export function listenRounds(h: Hadith, scope: Scope, band: AgeBand, count: number, seed: number): QuizRound[] {
  const cfg = bandConfig(band)
  const u = uniqueBy(units(h, scope), (x) => x.text)
  const picks = shuffle(u.map((_, i) => i), seed + 9).slice(0, count).sort((a, b) => a - b)
  return picks.map((i, r) => {
    const others = shuffle(u.filter((_, k) => k !== i), seed + r * 3 + 2).slice(0, Math.max(1, cfg.options - 1))
    return {
      id: `listen-${h.number}-${i}`,
      kicker: 'انظر ثم اختر',
      prompt: 'أي عبارة ظهرت قبل قليل؟',
      segment: u[i].segment,
      hadithOptions: true,
      flash: { text: u[i].text, ms: 1600 + 480 * u[i].text.split(' ').length },
      options: shuffle([
        { text: u[i].text, correct: true, feedback: 'أحسنت! هذه هي العبارة.' },
        ...others.map((x) => ({ text: x.text, feedback: 'هذه عبارة من الحديث، لكنها ليست التي ظهرت. يمكنك أن تراها مرة أخرى.' })),
      ], seed + r * 5 + 6),
    }
  })
}

// ───────────────────────── من الراوي؟
const firstTwo = (s: string) => s.split(' ').slice(0, 2).join(' ')
export function narratorRounds(pool: Hadith[], band: AgeBand, seed: number): QuizRound[] {
  const cfg = bandConfig(band)
  const names = uniqueBy(HADITHS.map((h) => h.narrator), (x) => x)
  return pool.slice(0, cfg.rounds).map((h, r) => {
    // skip names that overlap with the answer so no option is half right
    const others = shuffle(names.filter((n) => n !== h.narrator && !h.narrator.includes(firstTwo(n)) && !n.includes(firstTwo(h.narrator))), seed + h.number + r).slice(0, cfg.options - 1)
    const opening = h.segments[scopeSegments(h, 'main')[0]]?.text ?? ''
    return {
      id: `narrator-${h.number}`,
      kicker: `الحديث ${ar(h.number)} · ${h.title}`,
      prompt: 'من راوي هذا الحديث؟',
      stem: () => <p className={cn('hadith text-forest', cfg.big ? 'text-2xl' : 'text-xl')} dir="rtl" lang="ar">{opening} <span className="text-sun-deep">…</span></p>,
      hint: (
        <div>
          <p className="mb-1 text-xs font-semibold text-ink-soft">تلميح: هكذا يبدأ الحديث</p>
          <p className="hadith text-lg text-ink-soft" dir="rtl" lang="ar">{h.isnad}</p>
        </div>
      ),
      options: shuffle([
        { text: h.narrator, correct: true, feedback: `نعم، الراوي هو ${h.narrator}.` },
        ...others.map((n) => ({ text: n, feedback: 'راوي هذا الحديث صحابي آخر. اقرأ التلميح وحاول مرة أخرى.' })),
      ], seed + r * 5 + 8),
    }
  })
}

// ───────────────────────── أسئلة المحتوى التعليمي (للأحاديث التي لها درس تجريبي)
export function fromQuestions(qs: QuizQuestion[], band: AgeBand, seed: number, kicker?: string): QuizRound[] {
  const cfg = bandConfig(band)
  return qs.filter((q) => !q.ages || q.ages.includes(band)).map((q, r) => {
    const right = q.options.filter((o) => o.correct)
    // the youngest children choose between the answer and one alternative
    const wrong = band === '6-8' ? q.options.filter((o) => !o.correct).slice(0, Math.max(1, cfg.options - 1)) : q.options.filter((o) => !o.correct)
    return { id: q.id, kicker, prompt: q.prompt, options: shuffle([...right, ...wrong], seed + r * 3 + 1) }
  })
}

export function vocabPairs(h: Hadith, band: AgeBand): Pair[] {
  return (h.education?.vocabulary ?? []).slice(0, bandConfig(band).pairs).map((v, i) => ({ id: `${h.number}-v${i}`, a: v.word, b: v.meaning }))
}
export function meaningPairs(h: Hadith): Pair[] {
  return (h.education?.pairs ?? []).map((p, i) => ({ id: `${h.number}-m${i}`, a: p.meaning, b: p.example }))
}
/** طابق الحديث: each lesson hadith with one of its values, then with an everyday example. */
export function hadithValuePairs(demo: Hadith[]): { values: Pair[]; examples: Pair[] } {
  return {
    values: demo.map((h) => ({ id: `t-${h.number}`, a: h.title, b: h.education?.values[0] ?? '' })),
    examples: demo.map((h) => ({ id: `e-${h.number}`, a: h.title, b: h.education?.pairs[h.education.pairs.length - 1]?.example ?? '' })),
  }
}
