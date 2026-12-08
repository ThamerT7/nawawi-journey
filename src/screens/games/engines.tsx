import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Eye, EyeOff, HelpCircle, Lightbulb, RotateCcw } from 'lucide-react'
import { Button, ProgressBar } from '@/ui/kit'
import { GuideSays, type GuideMood } from '@/art/Guide'
import { ReadAloud, choicesText } from '@/ui/ReadAloud'
import { GUIDE, SAY } from '@/content/speech-static'
import { ar, cn, shuffle } from '@/lib/util'

/**
 * Four reusable game engines. None of them has a timer, lives, or a failure state:
 * a wrong tap explains and invites another try, and only the first try is scored.
 */

// ───────────────────────── shared result shape
export interface GameResult { correct: number; total: number; errors: string[]; missedSegments: number[] }
export const scoreOf = (r: Pick<GameResult, 'correct' | 'total'>) => (r.total ? r.correct / r.total : 0)

function Counter({ at, total, done }: { at: number; total: number; done?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <ProgressBar value={(at + (done ? 1 : 0)) / Math.max(1, total)} className="flex-1" label="التقدم في التحدي" />
      <span className="shrink-0 text-xs font-semibold tabular-nums text-ink-soft">{ar(Math.min(at + 1, total))} من {ar(total)}</span>
    </div>
  )
}

// ───────────────────────── 1. QuizRunner
export interface QuizOptionX { text: string; correct?: boolean; feedback?: string }
export interface QuizRound {
  id: string
  kicker?: string
  prompt: string
  /** context shown above the options; receives whether the round is solved (to fill a blank) */
  stem?: (solved: boolean) => ReactNode
  options: QuizOptionX[]
  /** options are hadith wording and use the hadith typeface */
  hadithOptions?: boolean
  /** index into hadith.segments, for focused practice later */
  segment?: number
  /** shown after the first unsuccessful try */
  hint?: ReactNode
  /** phrase shown briefly and then hidden before the options appear */
  flash?: { text: string; ms: number }
}

export function QuizRunner({ rounds, onFinish, big, finishLabel = 'إنهاء' }: { rounds: QuizRound[]; onFinish: (r: GameResult) => void; big?: boolean; finishLabel?: string }) {
  const [i, setI] = useState(0)
  const [tried, setTried] = useState<number[]>([])
  const [solved, setSolved] = useState(false)
  const [phase, setPhase] = useState<'flash' | 'pick'>(rounds[0]?.flash ? 'flash' : 'pick')
  const [shake, setShake] = useState<number | null>(null)
  const firstTry = useRef<boolean[]>([])
  const round = rounds[i]

  useEffect(() => {
    if (phase !== 'flash' || !round?.flash) return
    const t = window.setTimeout(() => setPhase('pick'), round.flash.ms)
    return () => window.clearTimeout(t)
  }, [phase, round])

  if (!round) return null
  const last = tried.length ? round.options[tried[tried.length - 1]] : null

  const choose = (k: number) => {
    if (solved || tried.includes(k)) return
    const opt = round.options[k]
    if (firstTry.current[i] === undefined) firstTry.current[i] = !!opt.correct
    setTried((t) => [...t, k])
    if (opt.correct) setSolved(true)
    else { setShake(k); window.setTimeout(() => setShake(null), 450) }
  }
  const next = () => {
    if (i + 1 < rounds.length) {
      setI(i + 1); setTried([]); setSolved(false); setPhase(rounds[i + 1].flash ? 'flash' : 'pick')
      return
    }
    const missed = rounds.filter((_, k) => !firstTry.current[k])
    onFinish({ correct: rounds.length - missed.length, total: rounds.length, errors: missed.map((r) => r.id), missedSegments: missed.flatMap((r) => (r.segment === undefined ? [] : [r.segment])) })
  }

  return (
    <div className="space-y-4">
      <Counter at={i} total={rounds.length} done={solved} />
      <div className="flex items-start gap-2">
        <div className="flex-1">
          {round.kicker && <p className="mb-1 text-xs font-semibold text-emerald-deep">{round.kicker}</p>}
          <h2 className={cn('font-display font-bold leading-snug text-forest', big ? 'text-2xl' : 'text-xl')}>{round.prompt}</h2>
        </div>
        {/* hadith wording is never read by the device voice */}
        <ReadAloud variant="icon" label="اقرأ لي السؤال" text={[round.prompt, !round.hadithOptions && choicesText(round.options.map((o) => o.text))]} />
      </div>

      {phase === 'flash' && round.flash ? (
        <motion.div key={`flash-${i}`} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="rounded-3xl bg-paper p-5 text-center shadow-card">
          <p className="mb-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-ink-soft"><Eye size={14} aria-hidden /> انظر جيدًا، ستختفي العبارة بعد لحظات</p>
          <p className={cn('hadith font-bold text-forest', big ? 'text-3xl' : 'text-2xl')} dir="rtl" lang="ar">{round.flash.text}</p>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-forest/10">
            <motion.div className="h-full rounded-full bg-sun" initial={{ width: '100%' }} animate={{ width: 0 }} transition={{ duration: round.flash.ms / 1000, ease: 'linear' }} />
          </div>
          <Button tone="ghost" size="sm" className="mt-2" onClick={() => setPhase('pick')}>أنا مستعد</Button>
        </motion.div>
      ) : (
        <>
          {round.stem && <div className="rounded-3xl bg-paper p-4 shadow-card">{round.stem(solved)}</div>}
          {round.flash && !solved && (
            <button onClick={() => setPhase('flash')} className="mx-auto flex min-h-11 items-center gap-1.5 rounded-full bg-forest/5 px-4 text-sm font-semibold text-forest active:scale-95">
              <EyeOff size={16} aria-hidden /> أرني العبارة مرة أخرى
            </button>
          )}
          <div className="grid gap-2.5" role="group" aria-label="الاختيارات">
            {round.options.map((o, k) => {
              const wasTried = tried.includes(k)
              const right = wasTried && o.correct
              const wrong = wasTried && !o.correct
              return (
                <motion.button
                  key={`${i}-${k}`}
                  onClick={() => choose(k)}
                  disabled={solved || wasTried}
                  animate={shake === k ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }}
                  transition={{ duration: 0.4 }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-2xl border-2 px-4 text-start transition',
                    big ? 'min-h-16 py-3' : 'min-h-14 py-2.5',
                    round.hadithOptions ? cn('hadith', big ? 'text-2xl' : 'text-xl') : cn('font-medium leading-relaxed', big ? 'text-lg' : 'text-base'),
                    right ? 'border-emerald bg-mint text-forest' : wrong ? 'border-coral/40 bg-[#fde3dc]/50 text-ink-soft' : solved ? 'border-cream-deep bg-paper text-ink-soft/70' : 'border-cream-deep bg-paper text-forest shadow-card active:scale-[0.985]',
                  )}
                >
                  <span className={cn('grid size-7 shrink-0 place-items-center rounded-full border-2 font-display text-sm font-bold', right ? 'border-emerald bg-emerald text-white' : wrong ? 'border-coral/50 text-coral-deep' : 'border-forest/20 text-forest/60')}>
                    {right ? <Check size={16} aria-label="صحيح" /> : wrong ? <RotateCcw size={13} aria-label="جرّب غيره" /> : ar(k + 1)}
                  </span>
                  <span className="min-w-0 flex-1" dir="rtl" lang="ar">{o.text}</span>
                </motion.button>
              )
            })}
          </div>

          <div aria-live="polite" className="min-h-4">
            <AnimatePresence mode="wait">
              {solved ? (
                <motion.div key="ok" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5 rounded-2xl bg-mint p-3 text-sm font-medium leading-relaxed text-forest">
                  <Check size={18} className="mt-0.5 shrink-0 text-emerald-deep" aria-hidden />
                  <span className="flex-1">{last?.feedback ?? 'أحسنت يا بطل!'}</span>
                  <ReadAloud variant="icon" className="size-9" text={last?.feedback ?? SAY.bravo} />
                </motion.div>
              ) : last ? (
                <motion.div key={`no-${tried.length}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-2">
                  <div className="flex gap-2.5 rounded-2xl bg-[#fdf0cc] p-3 text-sm font-medium leading-relaxed text-[#6d4f0c]">
                    <Lightbulb size={18} className="mt-0.5 shrink-0" aria-hidden />
                    <span className="flex-1">{last.feedback ?? 'اقتربت كثيرًا، حاول مرة أخرى.'}</span>
                    <ReadAloud variant="icon" className="size-9" text={last.feedback ?? SAY.almost} />
                  </div>
                  {round.hint && <div className="rounded-2xl bg-paper p-3 shadow-card">{round.hint}</div>}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          {solved && <Button block size="lg" onClick={next}>{i + 1 < rounds.length ? 'التالي' : finishLabel}</Button>}
        </>
      )}
    </div>
  )
}

// ───────────────────────── 2. ArrangeGame
export interface ArrangePiece { text: string; segment?: number }

export function ArrangeGame({ pieces, mode, onFinish, seed = 1, big, finishLabel = 'متابعة' }: { pieces: ArrangePiece[]; mode: 'segments' | 'words'; onFinish: (r: GameResult) => void; seed?: number; big?: boolean; finishLabel?: string }) {
  const pool = useMemo(() => {
    let s = shuffle(pieces.map((p, k) => ({ ...p, k })), seed)
    if (s.length > 1 && s.every((p, j) => p.text === pieces[j].text)) s = [...s.slice(1), s[0]]
    return s
  }, [pieces, seed])
  const [placed, setPlaced] = useState<number[]>([])
  const [missed, setMissed] = useState<number[]>([])
  const [nudge, setNudge] = useState<number | null>(null)
  const [reveal, setReveal] = useState(false)
  const [note, setNote] = useState('')
  const pos = placed.length
  const done = pos === pieces.length
  const miss = () => setMissed((m) => (m.includes(pos) ? m : [...m, pos]))

  const tap = (p: (typeof pool)[number]) => {
    if (done || placed.includes(p.k)) return
    if (p.text === pieces[pos].text) {
      setPlaced((l) => [...l, p.k]); setReveal(false)
      setNote(pos + 1 === pieces.length ? '' : 'أحسنت! ما الذي يأتي بعده؟')
    } else {
      miss(); setNudge(p.k); window.setTimeout(() => setNudge(null), 450)
      setNote(mode === 'segments' ? 'هذا المقطع من الحديث، لكن موضعه ليس هنا. جرّب مقطعًا آخر.' : 'هذه الكلمة من الحديث، لكن موضعها ليس هنا. جرّب غيرها.')
    }
  }
  const finish = () => onFinish({ correct: pieces.length - missed.length, total: pieces.length, errors: [], missedSegments: [...new Set(missed.flatMap((m) => (pieces[m].segment === undefined ? [] : [pieces[m].segment as number])))] })
  const byK = (k: number) => pool.find((p) => p.k === k)!
  const size = big ? 'text-2xl' : 'text-xl'

  return (
    <div className="space-y-4">
      <Counter at={Math.min(pos, pieces.length - 1)} total={pieces.length} done={done} />
      <div className={cn('min-h-24 rounded-3xl bg-paper p-3 shadow-card', mode === 'words' && 'p-4')}>
        {pos === 0 && <p className="grid min-h-16 place-items-center rounded-2xl border-2 border-dashed border-forest/15 text-sm text-ink-soft">{mode === 'segments' ? 'اضغط على المقطع الذي يبدأ به النص' : 'اضغط على الكلمة الأولى'}</p>}
        {mode === 'segments' ? (
          <ol className="space-y-2">
            {placed.map((k, j) => (
              <motion.li key={k} layout initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="flex items-start gap-2.5 rounded-2xl bg-mint px-3 py-1.5">
                <span className="mt-2 grid size-6 shrink-0 place-items-center rounded-full bg-emerald font-display text-xs font-bold text-white">{ar(j + 1)}</span>
                <span className={cn('hadith text-forest', size)} dir="rtl" lang="ar">{byK(k).text}</span>
              </motion.li>
            ))}
          </ol>
        ) : (
          <p className={cn('hadith font-bold text-forest', big ? 'text-3xl' : 'text-2xl')} dir="rtl" lang="ar">
            {placed.map((k) => <motion.span key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="inline-block">{byK(k).text}&nbsp;</motion.span>)}
          </p>
        )}
      </div>

      {!done && (
        <>
          <div className={cn(mode === 'segments' ? 'grid gap-2.5' : 'flex flex-wrap justify-center gap-2.5')}>
            {pool.filter((p) => !placed.includes(p.k)).map((p) => (
              <motion.button
                key={p.k} layout onClick={() => tap(p)}
                animate={nudge === p.k ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.4 }}
                className={cn('hadith rounded-2xl border-2 bg-paper px-4 text-forest shadow-card active:scale-[0.98]', size, mode === 'segments' ? 'min-h-14 w-full py-1 text-start' : 'min-h-12 py-0.5',
                  reveal && p.text === pieces[pos].text ? 'border-sun-deep bg-[#fdf0cc]' : 'border-cream-deep')}
                dir="rtl" lang="ar"
              >
                {p.text}
              </motion.button>
            ))}
          </div>
          <div className="flex items-center justify-between gap-3">
            <p aria-live="polite" className="min-h-5 flex-1 text-sm font-medium leading-relaxed text-ink-soft">{note}</p>
            <button onClick={() => { miss(); setReveal(true); setNote('لا بأس، هذا هو التالي. اضغط عليه.') }} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-forest/5 px-4 text-sm font-semibold text-forest active:scale-95">
              <HelpCircle size={16} aria-hidden /> ساعدني
            </button>
          </div>
        </>
      )}
      {done && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
          <p className="rounded-2xl bg-mint p-3 text-center font-display font-bold text-forest" aria-live="polite">أحسنت يا بطل! رتّبت النص كما هو.</p>
          <Button block size="lg" onClick={finish}>{finishLabel}</Button>
        </motion.div>
      )}
    </div>
  )
}

// ───────────────────────── 3. MatchPairs
export interface Pair { id: string; a: string; b: string }
const PAIR_TINTS = ['bg-mint border-emerald', 'bg-[#fdf0cc] border-sun-deep', 'bg-sky-soft border-sky', 'bg-lavender-soft border-lavender', 'bg-[#fde3dc] border-coral', 'bg-cream-deep border-forest/40']

export function MatchPairs({ pairs, aLabel, bLabel, onFinish, seed = 1, hadithA, finishLabel = 'متابعة' }: { pairs: Pair[]; aLabel: string; bLabel: string; onFinish: (r: GameResult) => void; seed?: number; hadithA?: boolean; finishLabel?: string }) {
  const right = useMemo(() => {
    let s = shuffle(pairs, seed + 5)
    if (s.length > 1 && s.every((p, j) => p.id === pairs[j].id)) s = [...s.slice(1), s[0]]
    return s
  }, [pairs, seed])
  const [sel, setSel] = useState<string | null>(null)
  const [matched, setMatched] = useState<string[]>([])
  const [missed, setMissed] = useState<string[]>([])
  const [nudge, setNudge] = useState<string | null>(null)
  const [note, setNote] = useState('اختر بطاقة من العمود الأول ثم ما يناسبها من الثاني.')
  const done = matched.length === pairs.length

  const pickB = (id: string) => {
    if (!sel) return setNote('ابدأ ببطاقة من العمود الأول.')
    if (id === sel) { setMatched((m) => [...m, id]); setSel(null); setNote(matched.length + 1 === pairs.length ? '' : 'أحسنت! اختر البطاقة التالية.') }
    else { setMissed((m) => (m.includes(sel) ? m : [...m, sel])); setNudge(id); window.setTimeout(() => setNudge(null), 450); setNote('ليست هذه ما يناسبها. تأمّل قليلًا وجرّب بطاقة أخرى.') }
  }
  const tint = (id: string) => PAIR_TINTS[matched.indexOf(id) % PAIR_TINTS.length]
  const badge = (id: string) => matched.includes(id) && <span className="absolute -top-2 right-2 grid size-6 place-items-center rounded-full bg-forest font-display text-xs font-bold text-cream">{ar(matched.indexOf(id) + 1)}</span>
  const base = 'relative flex min-h-16 w-full items-center rounded-2xl border-2 px-3 py-2 text-start text-[0.95rem] font-medium leading-relaxed transition'

  return (
    <div className="space-y-4">
      <Counter at={Math.min(matched.length, pairs.length - 1)} total={pairs.length} done={done} />
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          <p className="text-center text-xs font-semibold text-ink-soft">{aLabel}</p>
          {pairs.map((p) => {
            const m = matched.includes(p.id)
            return (
              <button key={p.id} disabled={m} aria-pressed={sel === p.id} onClick={() => { setSel(p.id); setNote('والآن اختر ما يناسبها.') }}
                className={cn(base, hadithA && 'hadith text-xl', m ? tint(p.id) : sel === p.id ? 'border-sun-deep bg-[#fdf0cc] text-forest shadow-card' : 'border-cream-deep bg-paper text-forest shadow-card active:scale-[0.98]')}>
                {badge(p.id)}<span dir="rtl" lang="ar">{p.a}</span>
              </button>
            )
          })}
        </div>
        <div className="space-y-2.5">
          <p className="text-center text-xs font-semibold text-ink-soft">{bLabel}</p>
          {right.map((p) => {
            const m = matched.includes(p.id)
            return (
              <motion.button key={p.id} disabled={m} onClick={() => pickB(p.id)} animate={nudge === p.id ? { x: [0, -7, 7, -4, 4, 0] } : { x: 0 }} transition={{ duration: 0.4 }}
                className={cn(base, m ? tint(p.id) : 'border-cream-deep bg-paper text-forest shadow-card active:scale-[0.98]')}>
                {badge(p.id)}<span dir="rtl" lang="ar">{p.b}</span>
              </motion.button>
            )
          })}
        </div>
      </div>
      <p aria-live="polite" className="min-h-5 text-center text-sm font-medium text-ink-soft">{note}</p>
      {done && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Button block size="lg" onClick={() => onFinish({ correct: pairs.length - missed.length, total: pairs.length, errors: missed, missedSegments: [] })}>{finishLabel}</Button>
        </motion.div>
      )}
    </div>
  )
}

// ───────────────────────── 4. RecallCards
export type RecallRating = 'easy' | 'good' | 'help'
export interface RecallCard { id: string; title: string; cue?: ReactNode; answer: ReactNode; segment?: number; hadith?: number }

export function RecallCards({ cards, onFinish, levels = 2, finishLabel = 'إنهاء' }: { cards: RecallCard[]; onFinish: (ratings: Record<string, RecallRating>) => void; levels?: 2 | 3; finishLabel?: string }) {
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(false)
  const ratings = useRef<Record<string, RecallRating>>({})
  const card = cards[i]
  if (!card) return null
  const rate = (r: RecallRating) => {
    ratings.current[card.id] = r
    if (i + 1 < cards.length) { setI(i + 1); setShown(false) } else onFinish({ ...ratings.current })
  }
  return (
    <div className="space-y-4">
      <Counter at={i} total={cards.length} />
      <motion.div key={card.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="rounded-3xl bg-paper p-4 shadow-card">
        <p className="font-display text-lg font-bold text-forest">{card.title}</p>
        {card.cue && <div className="mt-2">{card.cue}</div>}
        <div className={cn('mt-3 rounded-2xl p-4', shown ? 'bg-mint' : 'border-2 border-dashed border-forest/15 bg-cream')}>
          {shown ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{card.answer}</motion.div>
          ) : (
            <div className="grid place-items-center gap-2 py-4 text-center text-ink-soft">
              <EyeOff size={26} aria-hidden />
              <p className="text-sm font-medium leading-relaxed">سمّع بصوتك من حفظك، ثم اضغط لترى النص</p>
            </div>
          )}
        </div>
      </motion.div>
      {!shown ? (
        <Button block size="lg" tone="sun" icon={<Eye size={20} />} onClick={() => setShown(true)}>أظهر النص</Button>
      ) : (
        <div className="space-y-2">
          <p className="text-center text-sm font-semibold text-forest">كيف كان تذكّرك؟</p>
          <div className="flex gap-2">
            {levels === 3 && <Button className="flex-1" onClick={() => rate('easy')}>بسهولة</Button>}
            <Button className="flex-1" tone={levels === 3 ? 'sky' : 'emerald'} onClick={() => rate('good')}>تذكرته</Button>
            <Button className="flex-1" tone="cream" onClick={() => rate('help')}>احتجت مساعدة</Button>
          </div>
          {i + 1 === cards.length && <p className="text-center text-xs text-ink-soft">هذه آخر بطاقة · {finishLabel}</p>}
        </div>
      )}
    </div>
  )
}

// ───────────────────────── Summary
export function GameSummary({ title, result, lines = [], mood, children, actions }: { title?: string; result?: Pick<GameResult, 'correct' | 'total'>; lines?: { label: string; value: ReactNode }[]; mood?: GuideMood; children?: ReactNode; actions: ReactNode }) {
  const s = result ? scoreOf(result) : null
  const say = title ?? (s === null ? GUIDE.gameNice : s >= 0.8 ? SAY.bravo : s >= 0.5 ? GUIDE.gameProgress : SAY.almost)
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <GuideSays mood={mood ?? (s !== null && s >= 0.8 ? 'cheer' : 'happy')}>{say}</GuideSays>
      {(result || lines.length > 0) && (
        <dl className="divide-y divide-cream-deep rounded-3xl bg-paper px-4 shadow-card">
          {result && (
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="text-sm font-medium text-ink-soft">أصبت من المحاولة الأولى</dt>
              <dd className="font-display text-lg font-extrabold text-forest">{ar(result.correct)} من {ar(result.total)}</dd>
            </div>
          )}
          {lines.map((l) => (
            <div key={l.label} className="flex items-center justify-between gap-3 py-3">
              <dt className="text-sm font-medium text-ink-soft">{l.label}</dt>
              <dd className="text-end font-display font-bold text-forest">{l.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
      <div className="space-y-2">{actions}</div>
    </motion.div>
  )
}
