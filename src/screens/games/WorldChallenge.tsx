import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check, ChevronLeft, Lock } from 'lucide-react'
import type { ReviewResult } from '@/domain/types'
import { HADITHS, WORLDS, hadith as getHadith, type Hadith } from '@/content'
import { get, isMemorized, isStarted } from '@/engines/progress'
import { useActiveChild, useProgressMap, useStore } from '@/store'
import { Button, Notice, ProgressBar, Screen, Tag } from '@/ui/kit'
import { HadithParts } from '@/ui/hadith'
import { Confetti } from '@/ui/Confetti'
import { Chest } from '@/art/Chest'
import { GuideSays } from '@/art/Guide'
import { ageBand, ar, hadithCount } from '@/lib/util'
import { R } from '@/routes'
import { GameSummary, QuizRunner, RecallCards, type GameResult, type QuizRound, type RecallCard, type RecallRating } from './engines'
import { bandConfig, fromQuestions } from './builders'
import { GUIDE, GUIDE_SAY, GUIDE_WORLD } from '@/content/speech-static'

/** How many of a world's six hadiths must be memorized before its assessment opens. */
const READY = 4
const TO_REVIEW: Record<RecallRating, ReviewResult> = { easy: 'easy', good: 'good', help: 'forgot' }

interface Run { practice: boolean; full: boolean; cards: RecallCard[]; rounds: QuizRound[] }
interface Outcome { ratings: Record<string, RecallRating>; quiz: GameResult | null }

/** تحدي العالم — the cumulative assessment that closes an adventure world. */
export function WorldChallenge() {
  const { id } = useParams()
  const nav = useNavigate()
  const child = useActiveChild()
  const map = useProgressMap()
  const logReview = useStore((s) => s.logReview)
  const logActivity = useStore((s) => s.logActivity)
  const recordQuiz = useStore((s) => s.recordQuiz)
  const [run, setRun] = useState<Run | null>(null)
  const [stage, setStage] = useState<'gate' | 'recall' | 'quiz' | 'result'>('gate')
  const [ratings, setRatings] = useState<Record<string, RecallRating>>({})
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const world = WORLDS.find((w) => w.id === Number(id))
  if (!child) return <Navigate to={R.map} replace />
  if (!world) return <Navigate to={R.games} replace />

  const band = ageBand(child.age)
  const cfg = bandConfig(band)
  const list = HADITHS.filter((h) => h.number >= world.from && h.number <= world.to)
  const memorized = list.filter((h) => isMemorized(get(map, h.number)))
  const left = list.filter((h) => !isMemorized(get(map, h.number)))
  const ready = memorized.length >= READY

  const recallCard = (h: Hadith, earlier = false): RecallCard => ({
    id: `w-${h.number}`,
    hadith: h.number,
    title: `${earlier ? 'من عالم سابق · ' : ''}الحديث ${ar(h.number)} · ${h.title}`,
    cue: <p className="text-sm leading-relaxed text-ink-soft">{h.difficulty === 'long' ? 'سمّع ما تحفظه من هذا الحديث.' : 'سمّع الحديث كاملًا من حفظك.'}</p>,
    answer: <div className="scroll-y max-h-64"><HadithParts h={h} scope="main" size={band === '6-8' ? 'md' : 'sm'} labels={false} /></div>,
  })

  const start = (practice: boolean) => {
    // one memorized hadith from an earlier world keeps older knowledge alive
    const earlier = HADITHS.filter((h) => h.number < world.from && isMemorized(get(map, h.number)))
      .sort((a, b) => (get(map, a.number).retention.dueAt ?? Infinity) - (get(map, b.number).retention.dueAt ?? Infinity))[0]
    const lessons = memorized.filter((h) => h.meaningQuiz.length)
    const rounds = [
      ...lessons.flatMap((h) => fromQuestions(h.meaningQuiz, band, world.id + h.number, `الفهم · ${h.title}`).slice(0, band === '6-8' ? 1 : 2)),
      ...lessons.flatMap((h) => fromQuestions(h.applyQuiz, band, world.id + h.number, `موقف · ${h.title}`).slice(0, 1)),
    ].slice(0, cfg.rounds + 2)
    setRun({ practice, full: left.length === 0, cards: [...memorized.map((h) => recallCard(h)), ...(earlier ? [recallCard(earlier, true)] : [])], rounds })
    setRatings({}); setOutcome(null); setStage('recall')
  }

  const closeRecall = (r: Record<string, RecallRating>) => {
    setRatings(r)
    for (const c of run?.cards ?? []) if (c.hadith) logReview(c.hadith, TO_REVIEW[r[c.id] ?? 'help'])
    if (run?.rounds.length) setStage('quiz')
    else conclude(r, null)
  }
  const conclude = (r: Record<string, RecallRating>, quiz: GameResult | null) => {
    if (!run) return
    if (quiz) {
      // each lesson hadith gets its own evidence, split into understanding and application
      for (const h of memorized.filter((x) => x.meaningQuiz.length)) {
        const q = run.rounds.filter((x) => h.meaningQuiz.some((y) => y.id === x.id))
        const s = run.rounds.filter((x) => h.applyQuiz.some((y) => y.id === x.id))
        const miss = (set: QuizRound[]) => set.filter((x) => quiz.errors.includes(x.id))
        if (q.length) recordQuiz(h.number, 'understanding', q.length - miss(q).length, q.length, miss(q).map((x) => x.id))
        if (s.length) recordQuiz(h.number, 'application', s.length - miss(s).length, s.length)
      }
    }
    const good = run.cards.filter((c) => r[c.id] !== 'help').length
    const score = (good + (quiz?.correct ?? 0)) / Math.max(1, run.cards.length + (quiz?.total ?? 0))
    // only a full-world assessment is logged as the world result; partial runs are practice
    logActivity('game', undefined, run.full && !run.practice ? `world-${world.id}` : `world-${world.id}-practice`, score)
    setOutcome({ ratings: r, quiz })
    setStage('result')
  }

  const banner = (
    <div className="relative mb-4 overflow-hidden rounded-3xl p-4 shadow-card" style={{ background: `linear-gradient(160deg, ${world.palette.skyTop}, ${world.palette.skyBottom})` }}>
      <span className="pointer-events-none absolute -bottom-10 -left-6 size-36 rounded-full opacity-70" style={{ background: world.palette.far }} aria-hidden />
      <span className="pointer-events-none absolute -bottom-14 right-4 size-32 rounded-full opacity-80" style={{ background: world.palette.near }} aria-hidden />
      <div className="relative flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className={world.id === 7 ? 'text-xs font-semibold text-cream/80' : 'text-xs font-semibold text-forest/70'}>العالم {ar(world.id)} · الأحاديث {ar(world.from)}–{ar(world.to)}</p>
          <p className={world.id === 7 ? 'font-display text-2xl font-extrabold text-cream' : 'font-display text-2xl font-extrabold text-forest'}>{world.name}</p>
          <div className="mt-2 flex items-center gap-2">
            <ProgressBar value={memorized.length / list.length} tone="sun" className="flex-1 bg-white/50" label="المحفوظ من هذا العالم" />
            <span className={world.id === 7 ? 'text-xs font-bold text-cream' : 'text-xs font-bold text-forest'}>{ar(memorized.length)} من {ar(list.length)}</span>
          </div>
        </div>
        <Chest state={left.length === 0 ? 'near' : 'locked'} size={64} />
      </div>
    </div>
  )

  const rows = (items: Hadith[], action: (h: Hadith) => { label: string; to: string }) => (
    <ul className="space-y-2">
      {items.map((h) => {
        const a = action(h)
        return (
          <li key={h.number}>
            <button onClick={() => nav(a.to)} className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-paper px-3 text-start shadow-card active:scale-[0.985]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-mint font-display font-extrabold text-forest">{ar(h.number)}</span>
              <span className="min-w-0 flex-1 truncate font-display font-bold text-forest">{h.title}</span>
              <span className="shrink-0 text-xs font-semibold text-emerald-deep">{a.label}</span>
              <ChevronLeft size={16} className="shrink-0 text-ink-soft" aria-hidden />
            </button>
          </li>
        )
      })}
    </ul>
  )
  const learnAction = (h: Hadith) => ({ label: isStarted(get(map, h.number)) ? 'أكمل الحفظ' : 'ابدأ المحطة', to: R.hadith(h.number) })

  // ── result
  if (stage === 'result' && run && outcome) {
    const needHelp = run.cards.filter((c) => outcome.ratings[c.id] === 'help').map((c) => getHadith(c.hadith as number))
    const good = run.cards.length - needHelp.length
    const success = good / Math.max(1, run.cards.length) >= 0.6 && (!outcome.quiz || outcome.quiz.correct / Math.max(1, outcome.quiz.total) >= 0.5)
    const treasure = success && run.full && !run.practice
    return (
      <Screen title="تحدي العالم" subtitle={world.name} back={R.world(world.id)}>
        {treasure && <Confetti kind="stars" />}
        <GameSummary
          title={treasure ? GUIDE_WORLD.done(world.name) : success ? GUIDE.worldRecalled : GUIDE.worldClose}
          mood={treasure ? 'cheer' : success ? 'happy' : 'think'}
          lines={[
            { label: 'أحاديث سمّعتها من حفظك', value: `${ar(good)} من ${ar(run.cards.length)}` },
            ...(outcome.quiz ? [{ label: 'أسئلة الفهم والمواقف (من المحاولة الأولى)', value: `${ar(outcome.quiz.correct)} من ${ar(outcome.quiz.total)}` }] : []),
          ]}
          actions={
            <>
              {!success && <Button block size="lg" tone="sun" onClick={() => start(run.practice)}>أعد التحدي بعد المراجعة</Button>}
              <Button block size={success ? 'lg' : 'md'} tone={success ? 'emerald' : 'cream'} onClick={() => nav(R.map)}>عودة إلى طريقي</Button>
            </>
          }
        >
          {treasure && (
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.2 }} className="grid place-items-center gap-1 rounded-3xl bg-gradient-to-b from-[#fdf0cc] to-paper p-5 text-center shadow-card">
              <Chest state="approved" size={110} />
              <p className="text-xs font-semibold text-ink-soft">كنز هذا العالم</p>
              <p className="font-display text-2xl font-extrabold text-forest">{world.treasure}</p>
              <p className="text-xs leading-relaxed text-ink-soft">رمز لإنجازك التعليمي في {world.name}.</p>
            </motion.div>
          )}
          {success && !treasure && left.length > 0 && (
            <div className="space-y-2">
              <p className="px-1 text-sm font-semibold text-forest">بقي {hadithCount(left.length)} لتكتمل {world.name} وتحصل على «{world.treasure}»:</p>
              {rows(left, learnAction)}
            </div>
          )}
          {!success && needHelp.length > 0 && (
            <div className="space-y-2">
              <p className="px-1 text-sm font-semibold text-forest">خطتنا الصغيرة: نراجع هذه الأحاديث ثم نعود.</p>
              {rows(needHelp, (h) => ({ label: 'راجعه الآن', to: R.reviewRun(h.number) }))}
            </div>
          )}
          {!outcome.quiz && <Notice kind="placeholder" title="أسئلة الفهم لهذا العالم قيد الإعداد">حاور والديك في معاني ما حفظت؛ يؤكدان فهمك من «رفيق الطريق».</Notice>}
          {child.plan.requirements.parentVerification && <Notice kind="verified" title="بقي اعتماد والديك">اطلب من أحد والديك أن يستمع إليك ويعتمد حفظك من «رفيق الطريق».</Notice>}
        </GameSummary>
      </Screen>
    )
  }

  // ── running
  if (stage === 'recall' && run) {
    return (
      <Screen title="تحدي العالم" subtitle={`${world.name} · التسميع`} back={() => setStage('gate')}>
        <div className="space-y-3 pt-1">
          <Tag kind="verified" />
          <RecallCards cards={run.cards} levels={3} finishLabel="ثم ننتقل للأسئلة" onFinish={closeRecall} />
        </div>
      </Screen>
    )
  }
  if (stage === 'quiz' && run) {
    return (
      <Screen title="تحدي العالم" subtitle={`${world.name} · الفهم والتطبيق`} back={() => setStage('gate')}>
        <div className="space-y-3 pt-1">
          <Tag kind="demo" />
          <QuizRunner rounds={run.rounds} big={cfg.big} finishLabel="إنهاء التحدي" onFinish={(q) => conclude(ratings, q)} />
        </div>
      </Screen>
    )
  }

  // ── gate: ready, or a focused plan (never a failure screen)
  return (
    <Screen title="تحدي العالم" subtitle={world.tagline} back>
      {banner}
      {ready ? (
        <div className="space-y-4">
          <GuideSays mood="wave" say={left.length === 0 ? undefined : GUIDE_SAY.worldPartial}>
            {left.length === 0 ? GUIDE_WORLD.allMemorized(world.name) : `حفظت ${hadithCount(memorized.length)} من هذا العالم. نبدأ التحدي بما حفظت؟`}
          </GuideSays>
          <ul className="space-y-1.5 rounded-3xl bg-paper p-4 text-sm leading-relaxed text-ink shadow-card">
            <li className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-emerald" aria-hidden /> تسميع ما حفظته من أحاديث هذا العالم</li>
            <li className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-emerald" aria-hidden /> أسئلة فهم ومواقف من يومك</li>
            {world.id > 1 && <li className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-emerald" aria-hidden /> حديث واحد من عالم سابق للتثبيت</li>}
          </ul>
          <Button block size="lg" onClick={() => start(false)}>ابدأ التحدي</Button>
          {left.length > 0 && (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 px-1 text-sm font-semibold text-forest"><Lock size={14} aria-hidden /> «{world.treasure}» تُفتح بعد حفظ العالم كله. بقي:</p>
              {rows(left, learnAction)}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <GuideSays mood="think">
            {memorized.length === 0 ? GUIDE.worldWait : GUIDE.worldClose}
          </GuideSays>
          <div className="space-y-2">
            <p className="px-1 text-sm font-semibold text-forest">خطتنا: {hadithCount(Math.max(1, READY - memorized.length))} أخرى ويُفتح التحدي.</p>
            {rows(left.slice(0, 3), learnAction)}
          </div>
          {memorized.length > 0 && <Button block tone="cream" onClick={() => start(true)}>تدرّب الآن على ما حفظته</Button>}
        </div>
      )}
    </Screen>
  )
}
