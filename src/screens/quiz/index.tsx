import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, Ear, Lightbulb, Pause, Play, RotateCcw, Star, Trophy, Volume2, X } from 'lucide-react'
import { HADITHS, audibleSegments, audioTrack, hadith, scopeSegments } from '@/content'
import { useActiveChild, useHadithProgress, useStore } from '@/store'
import { useHadithAudio } from '@/lib/useHadithAudio'
import { R } from '@/routes'
import { ageBand, ar, cn } from '@/lib/util'
import { Guide, GuideSays } from '@/art/Guide'
import { Confetti } from '@/ui/Confetti'
import { Words } from '@/ui/hadith'
import { Button, Notice, Tag } from '@/ui/kit'
import { ReadAloud, choicesText } from '@/ui/ReadAloud'
import { GUIDE, GUIDE_SAY, SAY } from '@/content/speech-static'
import { usePlayback } from '@/screens/lesson/usePlayback'
import { buildContest, type ContestRound } from './rounds'

const LETTERS = ['أ', 'ب', 'ج', 'د']

function Stars({ results, total, at }: { results: boolean[]; total: number; at: number }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-1" role="img" aria-label={`${results.filter(Boolean).length} نجوم من ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <Star key={i} size={i === at ? 22 : 18} className={cn('transition-all', results[i] ? 'text-sun' : i === at ? 'text-cream' : 'text-cream/25')} fill={results[i] ? 'currentColor' : 'none'} strokeWidth={results[i] === false ? 1.5 : 2} />
      ))}
    </div>
  )
}

/** Stage 1: hear the whole hadith and follow the words before any question is asked. */
function ListenFirst({ n, onStart }: { n: number; onStart: () => void }) {
  const h = hadith(n)
  const track = audioTrack(n, 'hadith')
  const ids = track.url ? audibleSegments(n) : scopeSegments(h, 'main')
  const segs = ids.map((i) => ({ ...h.segments[i], id: i }))
  const pb = usePlayback({ segments: segs, track, speed: 1, repeat: 1, unit: 'all', listenRepeat: false, pauseMs: 0 })
  return (
    <div className="flex h-full flex-col">
      <div className="scroll-y no-scrollbar min-h-0 flex-1 px-4 pb-4">
        <GuideSays mood="listen" size={80}>{track.url ? GUIDE.quizListen : GUIDE.quizRead}</GuideSays>
        <div className="rounded-3xl bg-paper p-4 text-2xl shadow-card">
          {segs.map((s, i) => (
            <button key={s.id} onClick={() => pb.seek(i)} className={cn('block w-full rounded-2xl px-2 py-0.5 text-start transition-colors', i === pb.cur && pb.playing ? 'bg-[#fdf0cc]' : '')}>
              <Words text={s.text} highlight={i === pb.cur && pb.phase === 'speaking' ? pb.word : undefined} className={cn('font-bold text-forest', s.kind !== 'matn' && 'font-normal text-ink-soft')} />
            </button>
          ))}
        </div>
        {track.url ? (
          <div className="mt-4 grid place-items-center gap-2">
            <button onClick={pb.toggle} aria-label={pb.playing ? 'إيقاف مؤقت' : 'استمع للحديث'} className="edge grid size-20 place-items-center rounded-full bg-sun text-forest [--edge:#c9962d]">
              {pb.playing ? <Pause size={34} fill="currentColor" /> : <Play size={34} fill="currentColor" className="-scale-x-100" />}
            </button>
            <Tag kind="sim">قراءة بصوت اصطناعي بانتظار مراجعة النطق</Tag>
          </div>
        ) : (
          <Notice kind="offline" title="تسجيل هذا الحديث لم يُضف بعد" className="mt-3">المسابقة تعمل بالقراءة حتى يُضاف الصوت.</Notice>
        )}
      </div>
      <div className="shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
        <Button block size="lg" tone="sun" onClick={() => { pb.stop(); onStart() }}>هيا إلى المسابقة<ChevronLeft size={20} /></Button>
      </div>
    </div>
  )
}

/** One question. A star is won only on the first try; after a miss the child learns and tries again. */
function Round({ round, n, big, onDone }: { round: ContestRound; n: number; big: boolean; onDone: (firstTry: boolean) => void }) {
  const h = hadith(n)
  const audio = useHadithAudio(n)
  const [picked, setPicked] = useState<number | null>(null)
  const [missed, setMissed] = useState(false)
  const chosen = picked !== null ? round.options[picked] : null
  const solved = !!chosen?.correct
  const canHear = round.segment !== undefined && audio.canPlay(round.segment)

  // a listening round speaks its phrase as soon as it opens
  useEffect(() => {
    if (round.kind !== 'listen' || round.segment === undefined) return
    const t = window.setTimeout(() => audio.play(round.segment), 350)
    return () => { window.clearTimeout(t); audio.stop() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.id, audio.available])

  const choose = (i: number) => {
    if (solved) return
    setPicked(i)
    if (!round.options[i].correct) setMissed(true)
    else audio.stop()
  }

  return (
    <div className="flex h-full flex-col">
      <div className="scroll-y no-scrollbar min-h-0 flex-1 px-4 pb-4">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="rounded-[2rem] bg-paper p-5 shadow-card">
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-deep">
            {round.kind === 'listen' ? <Ear size={14} /> : round.kind === 'meaning' || round.kind === 'apply' ? <Lightbulb size={14} /> : <Star size={14} />}
            {round.kicker}
            {(round.kind === 'meaning' || round.kind === 'apply') && <Tag kind="demo" className="ms-auto">سؤال تجريبي</Tag>}
          </p>
          <div className="mt-2 flex items-start gap-2">
            <h2 className={cn('flex-1 font-display font-extrabold leading-snug text-forest', big ? 'text-2xl' : 'text-xl')}>{round.prompt}</h2>
            {/* hadith wording is heard from its recording, never from the device voice */}
            <ReadAloud variant="icon" label="اقرأ لي السؤال" text={[round.prompt, !round.hadithOptions && choicesText(round.options.map((o) => o.text))]} />
          </div>
          {round.kind === 'listen' && (
            <button onClick={() => (audio.playing !== null ? audio.stop() : audio.play(round.segment))} className="mt-3 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-sun font-display text-lg font-bold text-forest active:scale-[0.99]">
              {audio.playing !== null ? <Pause size={22} fill="currentColor" /> : <Volume2 size={22} />}{audio.playing !== null ? 'جارٍ التشغيل…' : 'استمع مرة أخرى'}
            </button>
          )}
          {round.kind === 'next' && round.segment !== undefined && (
            <div className="mt-3 rounded-2xl bg-[#fdf0cc] p-3">
              <Words text={h.segments[round.segment].text} className={cn('font-bold text-forest', big ? 'text-3xl' : 'text-2xl')} />
              {canHear && <button onClick={() => audio.play(round.segment)} className="mt-1 flex min-h-10 items-center gap-1.5 text-sm font-semibold text-emerald-deep"><Volume2 size={16} />استمع للمقطع</button>}
            </div>
          )}
        </motion.div>

        <div className="mt-3 space-y-2" role="group" aria-label="الاختيارات">
          {round.options.map((o, i) => {
            const isPicked = picked === i
            const state = isPicked ? (o.correct ? 'right' : 'wrong') : solved && o.correct ? 'right' : 'idle'
            return (
              <motion.button
                key={`${round.id}-${i}`}
                initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.06 * i }}
                onClick={() => choose(i)}
                disabled={solved}
                className={cn('flex w-full items-center gap-3 rounded-3xl border-2 p-3 text-start transition active:scale-[0.99]', big ? 'min-h-20' : 'min-h-16',
                  state === 'right' ? 'border-emerald bg-mint' : state === 'wrong' ? 'border-coral bg-[#fde3dc]' : 'border-transparent bg-paper shadow-card')}
              >
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold', state === 'right' ? 'bg-emerald text-white' : state === 'wrong' ? 'bg-coral text-white' : 'bg-forest text-sun')}>
                  {state === 'right' ? <Check size={20} /> : state === 'wrong' ? <X size={20} /> : LETTERS[i]}
                </span>
                {round.hadithOptions ? <Words text={o.text} className={cn('flex-1 font-bold text-forest', big ? 'text-2xl' : 'text-xl')} /> : <span className={cn('flex-1 font-semibold leading-snug text-forest', big ? 'text-xl' : 'text-base')}>{o.text}</span>}
              </motion.button>
            )
          })}
        </div>

        <AnimatePresence>
          {chosen && (
            <motion.div key={picked} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn('mt-3 flex gap-3 rounded-3xl p-4', solved ? 'bg-forest text-cream' : 'bg-cream text-forest')} aria-live="polite">
              {solved && <Guide mood="cheer" size={54} className="shrink-0" />}
              <div className="flex-1">
                <p className={cn('text-xs font-bold', solved ? 'text-sun' : 'text-coral-deep')}>{solved ? (missed ? 'وصلت إلى الجواب' : 'نجمة لك!') : 'ليس هذا، ولا بأس'}</p>
                <p className={cn('mt-0.5 leading-relaxed', big ? 'text-lg' : 'text-base')}>{chosen.feedback}</p>
                {!solved && <p className="mt-1 text-sm font-semibold text-emerald-deep">اختر الجواب الصحيح لنكمل.</p>}
              </div>
              <ReadAloud variant="icon" tone={solved ? 'light' : 'lavender'} label="اقرأ لي الشرح" text={[chosen.feedback]} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <div className="shrink-0 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2">
        <Button block size="lg" tone="sun" disabled={!solved} onClick={() => onDone(!missed)}>التالي<ChevronLeft size={20} /></Button>
      </div>
    </div>
  )
}

/** «مسابقة المعاني» — listen to the hadith, then a short contest whose questions carry its meanings. */
export function MeaningsContest() {
  const { n } = useParams()
  const nav = useNavigate()
  const num = Number(n)
  const child = useActiveChild()
  const p = useHadithProgress(num)
  const recordQuiz = useStore((s) => s.recordQuiz)
  const logActivity = useStore((s) => s.logActivity)
  const audio = audioTrack(num, 'hadith')
  const [run, setRun] = useState(1)
  const [stage, setStage] = useState<'listen' | 'play' | 'result'>('listen')
  const [at, setAt] = useState(0)
  const [results, setResults] = useState<boolean[]>([])
  const valid = !!child && num >= 1 && num <= HADITHS.length
  const h = hadith(valid ? num : 1)
  const band = ageBand(child?.age ?? 9)
  const rounds = useMemo(() => buildContest(h, band, child?.plan.scope ?? 'main', !!audio.url, run), [h, band, child?.plan.scope, audio.url, run])
  const [bestBefore] = useState(p.understanding.best)
  if (!valid) return <Navigate to={R.map} replace />

  const finish = (all: boolean[]) => {
    const of = (kind: ContestRound['kind']) => rounds.map((r, i) => ({ r, ok: all[i] })).filter((x) => x.r.kind === kind)
    const meaning = of('meaning'), apply = of('apply')
    if (meaning.length) recordQuiz(num, 'understanding', meaning.filter((x) => x.ok).length, meaning.length, meaning.filter((x) => !x.ok).map((x) => x.r.id))
    if (apply.length) recordQuiz(num, 'application', apply.filter((x) => x.ok).length, apply.length)
    logActivity('game', num, 'quiz', all.filter(Boolean).length / Math.max(1, all.length))
    setStage('result')
  }
  const next = (firstTry: boolean) => {
    const all = [...results, firstTry]
    setResults(all)
    if (at + 1 < rounds.length) setAt(at + 1); else finish(all)
  }
  const again = () => { setRun(run + 1); setAt(0); setResults([]); setStage('play') }

  const stars = results.filter(Boolean).length
  const meaningRounds = rounds.filter((r) => r.kind === 'meaning' || r.kind === 'apply')
  const ratio = stars / Math.max(1, rounds.length)
  const title = ratio === 1 ? 'نجم المعاني' : ratio >= 0.6 ? 'مستكشف المعاني' : 'على الطريق'

  return (
    <div className="relative flex h-full flex-col bg-forest">
      {stage === 'result' && ratio >= 0.6 && <Confetti kind="stars" count={28} />}
      <header className="shrink-0 px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-cream">
        <div className="flex items-center gap-2">
          <button onClick={() => nav(R.hadith(num))} aria-label="خروج من المسابقة" className="grid size-11 place-items-center rounded-full bg-white/10 active:scale-95"><X size={20} /></button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-xl font-extrabold">مسابقة المعاني</h1>
            <p className="truncate text-xs text-cream/70">الحديث {ar(num)} · {h.title}</p>
          </div>
          {stage === 'play' && <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold">{ar(at + 1)} / {ar(rounds.length)}</span>}
        </div>
        {stage !== 'listen' && <div className="mt-3"><Stars results={results} total={rounds.length} at={stage === 'play' ? at : -1} /></div>}
      </header>

      <div className="min-h-0 flex-1 rounded-t-[2rem] bg-cream pt-4">
        {stage === 'listen' && (
          <div className="flex h-full flex-col">
            {meaningRounds.length === 0 && <div className="px-4 pb-2"><Notice kind="placeholder" title="أسئلة المعاني لهذا الحديث قيد الإعداد والمراجعة">المسابقة الآن من نص الحديث نفسه: السماع، والتتابع، والراوي. فهم المعنى يؤكده الوالدان.</Notice></div>}
            <div className="min-h-0 flex-1"><ListenFirst n={num} onStart={() => setStage('play')} /></div>
          </div>
        )}
        {stage === 'play' && <Round key={`${run}-${rounds[at].id}`} round={rounds[at]} n={num} big={band === '6-8'} onDone={next} />}
        {stage === 'result' && (
          <div className="scroll-y no-scrollbar h-full px-4 pb-6">
            <div className="grid place-items-center text-center">
              <span className="grid size-20 place-items-center rounded-full bg-sun text-forest"><Trophy size={38} /></span>
              <h2 className="mt-2 font-display text-3xl font-extrabold text-forest">{title}</h2>
              <p className="text-ink-soft">جمعت {ar(stars)} من {ar(rounds.length)} نجوم من المحاولة الأولى</p>
              {meaningRounds.length > 0 && bestBefore > 0 && <p className="mt-1 text-xs font-semibold text-emerald-deep">{p.understanding.best > bestBefore ? 'تقدّمت على أفضل نتيجة سابقة لك!' : 'نتيجتك السابقة ما زالت محفوظة.'}</p>}
            </div>
            {meaningRounds.length > 0 && (
              <div className="mt-4 rounded-3xl bg-paper p-4 shadow-card">
                <p className="flex items-center gap-2 font-display text-lg font-extrabold text-forest"><Lightbulb size={18} className="text-sun-deep" />ما تعلمناه من الحديث</p>
                <ul className="mt-2 space-y-2">
                  {meaningRounds.map((r) => (
                    <li key={r.id} className="flex items-start gap-2 text-[0.95rem] leading-relaxed text-ink">
                      <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', results[rounds.indexOf(r)] ? 'bg-emerald text-white' : 'bg-sun text-forest')}>{results[rounds.indexOf(r)] ? <Check size={12} /> : <RotateCcw size={11} />}</span>
                      {r.takeaway}
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between gap-2"><ReadAloud text={[SAY.learnedContest, ...meaningRounds.map((r) => r.takeaway)]} /><Tag kind="demo" /></div>
              </div>
            )}
            <GuideSays mood={ratio >= 0.6 ? 'cheer' : 'happy'} size={76} className="mt-3" say={ratio === 1 ? GUIDE_SAY.quizPerfect : undefined}>
              {ratio === 1 ? `ما شاء الله يا ${child!.name}! فهمت الحديث فهمًا جميلًا.` : ratio >= 0.6 ? GUIDE.quizGood : GUIDE.quizStart}
            </GuideSays>
            <div className="mt-2 grid gap-2">
              {ratio < 1 && <Button tone="sun" size="lg" block icon={<RotateCcw size={18} />} onClick={again}>أعد المسابقة</Button>}
              <Button tone={ratio < 1 ? 'cream' : 'emerald'} size="lg" block onClick={() => nav(R.hadith(num))}>العودة إلى المحطة</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
