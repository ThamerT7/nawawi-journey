import type { AgeBand, QuizQuestion } from '@/domain/types'
import { HADITHS, audibleSegments, scopeSegments, type Hadith } from '@/content'
import { shuffle } from '@/lib/util'

export type RoundKind = 'listen' | 'next' | 'narrator' | 'meaning' | 'apply'
export interface ContestOption { text: string; correct?: boolean; feedback?: string }
export interface ContestRound {
  id: string
  kind: RoundKind
  kicker: string
  prompt: string
  options: ContestOption[]
  /** options are hadith wording and use the hadith typeface */
  hadithOptions?: boolean
  /** hadith segment to play (listen) or to show as the cue (next) */
  segment?: number
  /** the meaning this round leaves the child with */
  takeaway?: string
}

/** A different, well-mixed seed for every question, so the right answer has no habitual position. */
const seedOf = (id: string, run: number) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) + run * 131

const fromQuestion = (q: QuizQuestion, kind: 'meaning' | 'apply', young: boolean, run: number): ContestRound => {
  const seed = seedOf(q.id, run)
  const right = q.options.filter((o) => o.correct)
  const wrong = q.options.filter((o) => !o.correct)
  return {
    id: q.id,
    kind,
    kicker: kind === 'meaning' ? 'سؤال المعنى' : 'موقف من يومك',
    prompt: q.prompt,
    options: shuffle([...right, ...(young ? wrong.slice(0, 1) : wrong)], seed),
    takeaway: right[0]?.feedback.replace(/^أحسنت[^!.]*[!.]\s*/, ''),
  }
}

/**
 * Builds one run of «مسابقة المعاني» for a hadith.
 * Rounds made from the hadith's own words (hear it, continue it, name its narrator) need no written
 * content and exist for all 42. Meaning and everyday-situation rounds come from the question sets.
 * Every choice in the first three kinds is real wording from the same hadith or a real narrator name.
 */
export function buildContest(h: Hadith, band: AgeBand, scope: 'main' | 'full', withAudio: boolean, seed: number): ContestRound[] {
  const young = band === '6-8'
  const main = scopeSegments(h, 'main')
  const heard = new Set(audibleSegments(h.number))
  const rounds: ContestRound[] = []
  const pick = (exclude: number[], count: number, s: number) => shuffle(main.filter((i) => !exclude.includes(i)), s).slice(0, count)
  const texts = new Set<string>()
  const distinct = (ids: number[]) => ids.filter((i) => { const t = h.segments[i].text; if (texts.has(t)) return false; texts.add(t); return true })

  if (main.length >= 3) {
    if (withAudio) {
      const targets = shuffle(main.filter((i) => heard.has(i)), seed).slice(0, young ? 1 : 2)
      targets.forEach((seg, k) => {
        texts.clear(); texts.add(h.segments[seg].text)
        const others = distinct(pick([seg], young ? 1 : 2, seed + k + 3))
        rounds.push({
          id: `listen-${seg}`, kind: 'listen', kicker: 'استمع جيدًا', prompt: 'أي مقطع سمعته الآن؟', hadithOptions: true, segment: seg,
          options: shuffle([{ text: h.segments[seg].text, correct: true, feedback: 'أذن واعية! هذا هو المقطع.' }, ...others.map((i) => ({ text: h.segments[i].text, feedback: 'هذا مقطع آخر من الحديث. استمع مرة ثانية.' }))], seedOf(`listen-${h.number}-${seg}`, seed)),
        })
      })
    }
    const at = main[(seed * 3 + 1) % (main.length - 1)]
    const next = main[main.indexOf(at) + 1]
    texts.clear(); texts.add(h.segments[next].text); texts.add(h.segments[at].text)
    const others = distinct(pick([at, next], young ? 1 : 2, seed + 11))
    if (others.length) {
      rounds.push({
        id: `next-${at}`, kind: 'next', kicker: 'أكمل الحديث', prompt: 'ما الذي يأتي بعد هذا المقطع؟', hadithOptions: true, segment: at,
        options: shuffle([{ text: h.segments[next].text, correct: true, feedback: 'ممتاز، هكذا يتتابع نص الحديث.' }, ...others.map((i) => ({ text: h.segments[i].text, feedback: 'هذا من الحديث، لكن موضعه في مكان آخر.' }))], seedOf(`next-${h.number}-${at}`, seed)),
      })
    }
  }

  const narrators = [...new Set(HADITHS.map((x) => x.narrator))].filter((x) => x !== h.narrator)
  rounds.push({
    id: 'narrator', kind: 'narrator', kicker: 'من الراوي؟', prompt: `من روى حديث «${h.title}»؟`,
    options: shuffle([{ text: h.narrator, correct: true, feedback: `نعم، رواه ${h.narrator} رضي الله عنهم أجمعين.` }, ...shuffle(narrators, seed + h.number).slice(0, young ? 1 : 2).map((t) => ({ text: t, feedback: 'هذا راوٍ لحديث آخر من الأربعين.' }))], seedOf(`narrator-${h.number}`, seed)),
  })

  const fits = (q: QuizQuestion) => !q.ages || q.ages.includes(band)
  h.meaningQuiz.filter(fits).forEach((q) => rounds.push(fromQuestion(q, 'meaning', young, seed)))
  h.applyQuiz.filter(fits).forEach((q) => rounds.push(fromQuestion(q, 'apply', young, seed)))
  void scope
  return rounds
}
