import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import { hadith as getHadith } from '@/content'
import { useActiveChild, useStore } from '@/store'
import { Button, Notice, Tag } from '@/ui/kit'
import { ageBand, ar, cn } from '@/lib/util'
import { ArrangeGame, GameSummary, QuizRunner, scoreOf, type GameResult } from './engines'
import { arrangePieces, bandConfig, fromQuestions, missingRounds } from './builders'
import { GUIDE } from '@/content/speech-static'

type Stage = 'arrange' | 'missing' | 'quiz' | 'scenarios' | 'summary'
const STAGE_LABEL: Record<Exclude<Stage, 'summary'>, string> = { arrange: 'الترتيب', missing: 'الكلمات', quiz: 'الفهم', scenarios: 'المواقف' }
const add = (a: GameResult | null, b: GameResult): GameResult => (a ? { correct: a.correct + b.correct, total: a.total + b.total, errors: [...a.errors, ...b.errors], missedSegments: [...new Set([...a.missedSegments, ...b.missedSegments])] } : b)

/**
 * تحدي المحطة — the combined memorization and understanding check that closes a hadith station.
 * Rendered inside the lesson's play step; it records real results and leaves step completion to the lesson.
 */
export function StationChallenge({ hadith, onDone }: { hadith: number; onDone: () => void }) {
  const child = useActiveChild()
  const recordQuiz = useStore((s) => s.recordQuiz)
  const logActivity = useStore((s) => s.logActivity)
  const logSegmentLapse = useStore((s) => s.logSegmentLapse)
  const h = getHadith(hadith)
  const band = ageBand(child?.age ?? 9)
  const scope = child?.plan.scope ?? 'main'
  const cfg = bandConfig(band)
  const edu = h.education

  const [seed, setSeed] = useState(1)
  const [stage, setStage] = useState<Stage>('arrange')
  const [memo, setMemo] = useState<GameResult | null>(null)
  const [und, setUnd] = useState<GameResult | null>(null)
  const [app, setApp] = useState<GameResult | null>(null)
  const [retry, setRetry] = useState(false)

  const built = useMemo(() => {
    // segments that slipped before get the missing-word rounds first
    const lapses = useStore.getState().progress[child?.id ?? '']?.[hadith]?.segLapses ?? {}
    const prefer = Object.entries(lapses).sort((a, b) => b[1] - a[1]).map(([k]) => Number(k))
    return {
      arrange: arrangePieces(h, scope, band, seed),
      missing: missingRounds(h, scope, band, band === '12-14' ? 3 : 2, seed, prefer),
      quiz: fromQuestions(h.meaningQuiz, band, seed, 'أسئلة الفهم'),
      scenarios: fromQuestions(h.applyQuiz, band, seed, 'ماذا ستفعل؟'),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hadith, band, scope, seed])

  const stages = (['arrange', 'missing', ...(built.quiz.length ? ['quiz'] : []), ...(built.scenarios.length ? ['scenarios'] : [])] as Exclude<Stage, 'summary'>[])
  const after = (s: Exclude<Stage, 'summary'>): Stage => stages[stages.indexOf(s) + 1] ?? 'summary'

  const finishMemorization = (total: GameResult) => {
    setMemo(total)
    logActivity('game', hadith, 'station', scoreOf(total))
    total.missedSegments.forEach((seg) => logSegmentLapse(hadith, seg))
    setStage(after('missing'))
  }
  const closeQuiz = (r: GameResult) => {
    setUnd(r)
    recordQuiz(hadith, 'understanding', r.correct, r.total, r.errors)
    setStage(retry ? 'summary' : after('quiz'))
  }
  const closeScenarios = (r: GameResult) => { setApp(r); recordQuiz(hadith, 'application', r.correct, r.total); setStage('summary') }

  const undLow = und !== null && scoreOf(und) < 0.67
  const of = (r: GameResult | null) => (r ? `${ar(r.correct)} من ${ar(r.total)}` : '—')

  return (
    <div className="space-y-4">
      {stage !== 'summary' && (
        <ol className="flex gap-1.5" aria-label="مراحل تحدي المحطة">
          {stages.map((s) => {
            const at = stages.indexOf(stage as Exclude<Stage, 'summary'>)
            const k = stages.indexOf(s)
            return (
              <li key={s} aria-current={s === stage ? 'step' : undefined} className={cn('flex min-h-8 flex-1 items-center justify-center gap-1 rounded-full text-xs font-semibold', k < at ? 'bg-emerald text-white' : s === stage ? 'bg-forest text-cream' : 'bg-forest/8 text-ink-soft')}>
                {k < at && <Check size={12} aria-hidden />}{STAGE_LABEL[s]}
              </li>
            )
          })}
        </ol>
      )}

      {stage === 'arrange' && (
        <>
          <p className="font-display text-xl font-bold text-forest">رتّب {built.arrange.mode === 'segments' ? 'مقاطع' : 'كلمات'} الحديث</p>
          <ArrangeGame key={`a${seed}`} pieces={built.arrange.pieces} mode={built.arrange.mode} seed={seed} big={cfg.big} onFinish={(r) => { if (built.missing.length) { setMemo(r); setStage('missing') } else finishMemorization(r) }} />
        </>
      )}
      {stage === 'missing' && <QuizRunner key={`m${seed}`} rounds={built.missing} big={cfg.big} finishLabel="متابعة" onFinish={(r) => finishMemorization(add(memo, r))} />}
      {stage === 'quiz' && (
        <>
          <Tag kind="demo" />
          <QuizRunner key={`q${seed}`} rounds={built.quiz} big={cfg.big} finishLabel="متابعة" onFinish={closeQuiz} />
        </>
      )}
      {stage === 'scenarios' && (
        <>
          <Tag kind="demo" />
          <QuizRunner key={`s${seed}`} rounds={built.scenarios} big={cfg.big} finishLabel="إنهاء التحدي" onFinish={closeScenarios} />
        </>
      )}

      {stage === 'summary' && (
        <GameSummary
          title={undLow ? GUIDE.stationRetry : GUIDE.stationDone}
          mood={undLow ? 'think' : 'cheer'}
          lines={[
            { label: 'ترتيب النص وكلماته (من المحاولة الأولى)', value: of(memo) },
            ...(und ? [{ label: 'أسئلة الفهم', value: of(und) }] : []),
            ...(app ? [{ label: 'مواقف التطبيق', value: of(app) }] : []),
            ...(memo && memo.missedSegments.length ? [{ label: 'مقاطع تحتاج تدريبًا أكثر', value: ar(memo.missedSegments.length) }] : []),
          ]}
          actions={
            <>
              {undLow && <Button block tone="sun" onClick={() => { setRetry(true); setSeed((s) => s + 1); setStage('quiz') }}>أعد أسئلة الفهم</Button>}
              <Button block size="lg" tone={undLow ? 'cream' : 'emerald'} onClick={onDone}>متابعة</Button>
            </>
          }
        >
          {h.meaningQuiz.length === 0 && (
            <Notice kind="placeholder" title="فهم هذا الحديث يُؤكَّد مع الوالدين">
              أسئلة المعنى لهذا الحديث قيد الإعداد والمراجعة العلمية. اطلب من أحد والديك أن يحاورك في معناه، ثم يؤكد فهمك من «رفيق الطريق».
            </Notice>
          )}
        </GameSummary>
      )}
    </div>
  )
}
