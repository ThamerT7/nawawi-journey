import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, Eye, HelpingHand, Hourglass, Lightbulb, Sparkles, X } from 'lucide-react'
import type { ReviewResult } from '@/domain/types'
import { hadith, scopeSegments } from '@/content'
import { get, isMemorized } from '@/engines/progress'
import { INTERVALS, RESULT_META, dueHadiths, intervalLabel } from '@/engines/srs'
import { ar, cn, fmtDate, hadithCount, relDay } from '@/lib/util'
import { R } from '@/routes'
import { nowOf, useActiveChild, useNow, useProgressMap, useStore } from '@/store'
import { Guide, GuideSays } from '@/art/Guide'
import { Button, Card, Empty, ProgressBar, Screen, Tag } from '@/ui/kit'
import { HadithIcon } from '@/ui/HadithIcon'
import { Rungs, memorizedHadiths, rungOf } from './common'
import { GUIDE } from '@/content/speech-static'

interface Outcome { n: number; result: ReviewResult; dueAt: number | null; from: number; to: number; missed: number }
type Phase = 'recall' | 'check' | 'rated'

const RESULT_UI: Record<ReviewResult, { icon: typeof Check; cls: string; say: string }> = {
  easy: { icon: Sparkles, cls: 'bg-emerald text-white [--edge:#1f6a56]', say: GUIDE.reviewEasy },
  good: { icon: Check, cls: 'bg-sky text-forest [--edge:#5aa6cf]', say: GUIDE.reviewGood },
  hard: { icon: Hourglass, cls: 'bg-sun text-forest [--edge:#c9962d]', say: GUIDE.reviewHard },
  forgot: { icon: HelpingHand, cls: 'bg-coral text-white [--edge:#c7614d]', say: GUIDE.reviewForgot },
}
/** How many opening words the child sees before recalling: fewer as the hadith climbs the ladder. */
const cueSize = (intervalIndex: number) => (intervalIndex <= 0 ? 4 : intervalIndex === 1 ? 3 : intervalIndex === 2 ? 2 : intervalIndex <= 4 ? 1 : 0)

/** A retrieval-practice session: recall first, then check against the verified text, then rate. */
export function ReviewRun() {
  const child = useActiveChild()
  const map = useProgressMap()
  const now = useNow()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const logReview = useStore((s) => s.logReview)
  const logSegmentLapse = useStore((s) => s.logSegmentLapse)

  const hParam = Number(params.get('h')) || 0
  const [queue, setQueue] = useState<number[]>(() => {
    const s = useStore.getState()
    const m = s.activeChildId ? s.progress[s.activeChildId] : undefined
    return hParam ? [hParam] : dueHadiths(m, nowOf(s))
  })
  const [at, setAt] = useState(0)
  const [phase, setPhase] = useState<Phase>('recall')
  const [hints, setHints] = useState(0)
  const [revealed, setRevealed] = useState(0)
  const [missed, setMissed] = useState<number[]>([])
  const [outcomes, setOutcomes] = useState<Outcome[]>([])

  const n = queue[at]
  const h = n ? hadith(n) : null
  const p = n ? get(map, n) : null
  const segs = useMemo(() => (h && child ? scopeSegments(h, child.plan.scope) : []), [h, child])

  if (!child) return <Navigate to={R.map} replace />

  // ── nothing queued: offer a voluntary review
  if (!queue.length) {
    const list = memorizedHadiths(map)
    return (
      <Screen title="مراجعة اختيارية" back={R.review}>
        {list.length ? (
          <>
            <GuideSays mood="happy" size={84}>{GUIDE.reviewNothingDue}</GuideSays>
            <div className="mt-2 space-y-2">
              {list.map((x) => (
                <Card key={x.number} onClick={() => setQueue([x.number])} className="flex items-center gap-3 p-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-mint text-emerald-deep"><HadithIcon name={x.icon} size={20} /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-display font-bold text-forest">{x.title}</span><span className="block text-xs text-ink-soft">الحديث {ar(x.number)}</span></span>
                  <Rungs index={rungOf(get(map, x.number))} />
                  <ChevronLeft size={18} className="text-ink-soft" aria-hidden />
                </Card>
              ))}
            </div>
          </>
        ) : (
          <Empty title="لا محفوظات للمراجعة بعد" art={<Guide mood="think" size={120} />}>حين تحفظ أول حديث يبدأ زادك هنا.</Empty>
        )}
      </Screen>
    )
  }

  // ── summary
  if (at >= queue.length) {
    const strong = outcomes.filter((o) => o.result === 'easy' || o.result === 'good').length
    return (
      <Screen title="انتهت الجلسة" back={R.review} tone="sky">
        <div className="grid place-items-center pt-2 text-center">
          <Guide mood="cheer" size={130} float />
          <h2 className="mt-2 text-2xl font-extrabold text-forest">أحسنت، راجعت {hadithCount(outcomes.length)}</h2>
          <p className="mt-1 text-sm text-ink-soft">{strong === outcomes.length ? 'تذكرتها كلها تذكرًا جيدًا.' : 'بعضها يحتاج مراجعة أقرب، وهذا طبيعي في طريق التثبيت.'}</p>
        </div>
        <div className="mt-4 space-y-2">
          {outcomes.map((o) => {
            const U = RESULT_UI[o.result]
            return (
              <Card key={o.n} className="flex items-center gap-3 p-3">
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', U.cls)}><U.icon size={18} aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-display font-bold text-forest">{hadith(o.n).title}</span>
                  <span className="block text-xs text-ink-soft">{RESULT_META[o.result].label}{o.dueAt ? ` · القادمة ${relDay(o.dueAt, now)}` : ''}</span>
                </span>
                <Rungs index={o.to} />
              </Card>
            )
          })}
        </div>
        <p className="mt-4 rounded-2xl bg-paper p-3 text-center text-[0.82rem] leading-relaxed text-forest shadow-card">كل ما كسبته من إنجازات وكنوز محفوظ لك. المراجعة تقوّي الحفظ ولا تنقص شيئًا.</p>
        <div className="mt-4 grid gap-2">
          <Button block size="lg" onClick={() => nav(R.review)}>العودة إلى زاد الطريق</Button>
          <Button block tone="cream" onClick={() => nav(R.map)}>إلى الطريق</Button>
        </div>
      </Screen>
    )
  }

  if (!h || !p) return <Navigate to={R.review} replace />
  if (!isMemorized(p)) {
    return (
      <Screen title={h.title} back={R.review}>
        <Empty title="هذا الحديث لم يُحفظ بعد" art={<Guide mood="think" size={120} />}>المراجعة تبدأ بعد أن تحفظه. هيا نكمل محطته أولًا.</Empty>
        <Button block size="lg" onClick={() => nav(R.hadith(h.number))}>إلى محطة الحديث</Button>
      </Screen>
    )
  }

  const firstWords = h.segments[segs[0]].text.split(' ')
  const cue = Math.min(firstWords.length, cueSize(p.retention.intervalIndex) + hints)
  const allRevealed = revealed >= segs.length
  const toggleMissed = (seg: number) => setMissed((m) => (m.includes(seg) ? m.filter((x) => x !== seg) : [...m, seg]))
  const suggested: ReviewResult = missed.length === 0 ? (hints ? 'good' : 'easy') : missed.length <= Math.max(1, Math.floor(segs.length / 4)) ? 'hard' : 'forgot'

  const rate = (result: ReviewResult) => {
    const from = rungOf(p)
    missed.forEach((seg) => logSegmentLapse(h.number, seg))
    logReview(h.number, result)
    const s = useStore.getState()
    const after = s.progress[child.id]?.[h.number]?.retention
    setOutcomes((o) => [...o, { n: h.number, result, dueAt: after?.dueAt ?? null, from, to: after ? Math.max(0, after.intervalIndex) : from, missed: missed.length }])
    setPhase('rated')
  }
  const next = () => { setAt((i) => i + 1); setPhase('recall'); setHints(0); setRevealed(0); setMissed([]) }
  const last = outcomes[outcomes.length - 1]

  return (
    <Screen
      title="جلسة مراجعة"
      subtitle={`الحديث ${ar(at + 1)} من ${ar(queue.length)}`}
      back={R.review}
      tone="sky"
      header={<div className="px-4 pb-2"><ProgressBar value={(at + (phase === 'rated' ? 1 : phase === 'check' ? 0.5 : 0)) / queue.length} tone="forest" label="تقدم الجلسة" /></div>}
      footer={
        phase === 'recall' ? (
          <div className="grid gap-2">
            <Button block size="lg" icon={<Eye size={20} />} onClick={() => { setPhase('check'); setRevealed(1) }}>سمّعتُ، أرني النص</Button>
            {cue < firstWords.length && <Button block tone="cream" size="sm" icon={<Lightbulb size={16} />} onClick={() => setHints((x) => x + 1)}>كلمة مساعدة</Button>}
          </div>
        ) : phase === 'check' && !allRevealed ? (
          <div className="flex gap-2">
            <Button className="flex-1" size="lg" onClick={() => setRevealed((r) => r + 1)}>المقطع التالي</Button>
            <Button tone="cream" size="lg" onClick={() => setRevealed(segs.length)}>الكل</Button>
          </div>
        ) : phase === 'rated' ? (
          <Button block size="lg" tone="sun" onClick={next}>{at + 1 < queue.length ? 'الحديث التالي' : 'إنهاء الجلسة'}</Button>
        ) : undefined
      }
    >
      <AnimatePresence mode="wait">
        {phase === 'recall' && (
          <motion.div key={`recall-${h.number}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card className="grain mt-1 p-5 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-mint text-emerald-deep"><HadithIcon name={h.icon} size={30} /></span>
              <p className="mt-3 text-xs text-ink-soft">الحديث {ar(h.number)} · عن {h.narrator}</p>
              <h2 className="text-2xl font-extrabold text-forest">{h.title}</h2>
              <div className="mt-4 rounded-2xl bg-cream p-4">
                {cue > 0 ? (
                  <p className="hadith text-2xl font-bold text-forest">{firstWords.slice(0, cue).join(' ')} <span className="text-forest/30">…</span></p>
                ) : (
                  <p className="text-sm font-medium text-ink-soft">حفظك لهذا الحديث قوي، فلن نعطيك بداية. تذكّره من عنوانه.</p>
                )}
              </div>
              <div className="mt-3 flex items-center justify-center gap-2"><Rungs index={rungOf(p)} /><span className="text-xs text-ink-soft">يُراجع كل {ar(INTERVALS[rungOf(p)])} {INTERVALS[rungOf(p)] === 1 ? 'يوم' : INTERVALS[rungOf(p)] <= 10 ? 'أيام' : 'يومًا'}</span></div>
            </Card>
            <GuideSays mood="listen" size={84} className="mt-4">{GUIDE.reviewRecall}</GuideSays>
          </motion.div>
        )}

        {phase === 'check' && (
          <motion.div key={`check-${h.number}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-2 flex items-center justify-between gap-2 px-1">
              <p className="text-sm font-semibold text-forest">قارن ما قلتَه بالنص</p>
              <Tag kind="verified" />
            </div>
            <p className="mb-2 px-1 text-xs text-ink-soft">اضغط على أي مقطع فاتك أو أخطأت فيه. هذا يساعدنا أن نعرف ما يحتاج تدريبًا.</p>
            <div className="space-y-2">
              {segs.slice(0, revealed).map((seg, i) => {
                const miss = missed.includes(seg)
                return (
                  <motion.button
                    key={seg}
                    initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                    onClick={() => toggleMissed(seg)}
                    aria-pressed={miss}
                    className={cn('flex w-full items-start gap-3 rounded-3xl border-2 p-3 text-start transition', miss ? 'border-dashed border-coral-deep bg-[#fde3dc]' : 'border-transparent bg-paper shadow-card')}
                  >
                    <span className={cn('mt-2 grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold', miss ? 'bg-coral text-white' : 'bg-mint text-emerald-deep')}>{miss ? <X size={14} aria-hidden /> : ar(i + 1)}</span>
                    <span className="hadith min-w-0 flex-1 text-xl text-forest">{h.segments[seg].text}</span>
                    {miss && <span className="mt-2 shrink-0 text-[0.7rem] font-semibold text-coral-deep">فاتني</span>}
                  </motion.button>
                )
              })}
            </div>
            {!allRevealed && <p className="mt-3 text-center text-xs text-ink-soft">{ar(revealed)} من {ar(segs.length)} مقاطع</p>}

            {allRevealed && (
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                <p className="mb-2 px-1 font-display text-lg font-bold text-forest">كيف كان تذكّرك؟</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(Object.keys(RESULT_META) as ReviewResult[]).map((r) => {
                    const U = RESULT_UI[r]
                    return (
                      <button key={r} onClick={() => rate(r)} className={cn('edge relative flex min-h-24 flex-col items-center justify-center gap-1 rounded-3xl p-3 text-center', U.cls)}>
                        {suggested === r && <span className="absolute -top-2 rounded-full bg-forest px-2 py-0.5 text-[0.62rem] font-semibold text-cream">يناسب ما حدّدتَه</span>}
                        <U.icon size={24} aria-hidden />
                        <span className="font-display text-[0.95rem] font-bold leading-tight">{RESULT_META[r].label}</span>
                        <span className="text-[0.68rem] leading-tight opacity-85">{RESULT_META[r].hint}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-3 text-center text-xs text-ink-soft">اختر بصدق: الجواب يضبط موعد المراجعة القادم فقط، ولا ينقص من إنجازاتك شيئًا.</p>
              </motion.div>
            )}
          </motion.div>
        )}

        {phase === 'rated' && last && (
          <motion.div key={`rated-${h.number}`} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="pt-2">
            <GuideSays mood={last.result === 'forgot' ? 'calm' : 'cheer'} size={96}>{RESULT_UI[last.result].say}</GuideSays>
            <Card className="mt-3 p-5 text-center">
              <p className="text-xs text-ink-soft">موعد المراجعة القادم</p>
              <p className="font-display text-3xl font-extrabold text-forest">{last.dueAt ? relDay(last.dueAt, now) : '—'}</p>
              {last.dueAt && <p className="text-sm text-ink-soft">{fmtDate(last.dueAt)}</p>}
              <div className="mt-4 flex items-center justify-center gap-3">
                <Rungs index={last.to} moved={last.to !== last.from ? last.to : undefined} className="scale-150" />
              </div>
              <p className="mt-4 text-sm font-medium text-forest">
                {last.to > last.from ? `صعد الحديث إلى درجة «${intervalLabel(last.to)}»` : last.to < last.from ? `سنراجعه أقرب: «${intervalLabel(last.to)}»` : `يبقى على درجة «${intervalLabel(last.to)}»`}
              </p>
              {last.missed > 0 && <p className="mt-1 text-xs text-ink-soft">سجّلنا {ar(last.missed)} {last.missed === 1 ? 'مقطعًا يحتاج' : 'مقاطع تحتاج'} تدريبًا مركّزًا.</p>}
            </Card>
            <p className="mt-3 text-center text-xs text-ink-soft">إنجازاتك وكنوزك السابقة محفوظة كما هي.</p>
          </motion.div>
        )}
      </AnimatePresence>
    </Screen>
  )
}
