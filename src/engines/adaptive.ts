import type { ActivityEvent, ChildProfile, ProgressMap } from '@/domain/types'
import { HADITHS, hadith, scopeSegments } from '@/content'
import { DAY, ar, hadithCount, startOfDay } from '@/lib/util'
import { R } from '@/routes'
import { get, isComplete, isMemorized, isStarted, isUnderstood, nextHadith, nextStep, STEPS } from './progress'
import { dueHadiths } from './srs'

export interface Recommendation {
  id: string
  kind: 'review' | 'segment' | 'understand' | 'continue' | 'start' | 'parent'
  title: string
  /** the observed evidence that produced this recommendation */
  reason: string
  to: string
  hadith?: number
}

/** Chooses the most useful next activities from what the child has actually done. */
export function recommend(child: ChildProfile, map: ProgressMap | undefined, now: number): Recommendation[] {
  const out: Recommendation[] = []
  const due = dueHadiths(map, now)
  if (due.length) out.push({ id: 'due', kind: 'review', title: `راجع ${hadithCount(due.length)}`, reason: 'حان موعد مراجعتها في جدول التثبيت', to: R.reviewRun() })

  for (const h of HADITHS) {
    const p = get(map, h.number)
    if (!isStarted(p)) continue
    // a segment that keeps slipping: practise that segment, not the whole hadith
    const worst = Object.entries(p.segLapses).sort((a, b) => b[1] - a[1])[0]
    if (worst && worst[1] >= 2) {
      const pos = scopeSegments(h, child.plan.scope).indexOf(Number(worst[0]))
      out.push({ id: `seg-${h.number}`, kind: 'segment', hadith: h.number, title: `تمرين مركّز على مقطع من «${h.title}»`, reason: `تعثّر المقطع ${ar(pos + 1)} ${ar(worst[1])} مرات`, to: `${R.step(h.number, 'memorize')}?focus=${worst[0]}` })
    }
    // memorized but meaning not yet shown: understanding activities, not more repetition
    if (isMemorized(p) && !isUnderstood(p)) {
      out.push(h.meaningQuiz.length
        ? { id: `und-${h.number}`, kind: 'understand', hadith: h.number, title: `مسابقة المعاني لحديث «${h.title}»`, reason: p.understanding.attempts ? 'حُفظ الحديث وما زالت أسئلة المعاني تحتاج محاولة' : 'حُفظ الحديث ولم تُجرَّب مسابقة المعاني بعد', to: R.quiz(h.number) }
        : { id: `und-${h.number}`, kind: 'parent', hadith: h.number, title: `ناقش معنى «${h.title}» مع والديك`, reason: 'حُفظ الحديث، وفهمه يُقيَّم مع الوالدين', to: R.hadith(h.number) })
    }
  }
  const nextN = nextHadith(map, child.plan)
  const np = get(map, nextN)
  const step = nextStep(np)
  if (isStarted(np) && step && !isComplete(np, child.plan, hadith(nextN))) {
    out.push({ id: `cont-${nextN}`, kind: 'continue', hadith: nextN, title: `أكمل «${hadith(nextN).title}»`, reason: `الخطوة التالية: ${STEPS.find((s) => s.id === step)!.label}`, to: R.step(nextN, step) })
  } else if (!isStarted(np)) {
    out.push({ id: `start-${nextN}`, kind: 'start', hadith: nextN, title: `ابدأ محطة «${hadith(nextN).title}»`, reason: 'المحطة التالية على الطريق', to: R.hadith(nextN) })
  }
  return out
}

export interface Insight { text: string; evidence: string }

/** Parent-facing insights. Each one is produced only when the log supports it. */
export function insights(child: ChildProfile, map: ProgressMap | undefined, activity: ActivityEvent[], now: number): Insight[] {
  const out: Insight[] = []
  const mine = activity.filter((a) => a.childId === child.id)
  const week = mine.filter((a) => a.at >= now - 7 * DAY)

  const memorizedThisWeek = new Set(week.filter((a) => a.type === 'recite' && a.hadith && isMemorized(get(map, a.hadith))).map((a) => a.hadith))
  if (memorizedThisWeek.size) {
    const understood = [...memorizedThisWeek].filter((n) => isUnderstood(get(map, n as number))).length
    out.push({
      text: `أتم ${child.name} حفظ ${hadithCount(memorizedThisWeek.size)} هذا الأسبوع${understood ? ` وأظهر فهم ${understood === memorizedThisWeek.size ? 'معانيها الأساسية' : hadithCount(understood) + ' منها'}` : ''}.`,
      evidence: `${ar(memorizedThisWeek.size)} تسميع مسجّل خلال ٧ أيام`,
    })
  }

  const shortClean = HADITHS.filter((h) => h.difficulty === 'short' && isMemorized(get(map, h.number)) && Object.values(get(map, h.number).segLapses).reduce((a, b) => a + b, 0) === 0).length
  const longLapses = HADITHS.filter((h) => h.difficulty === 'long').reduce((a, h) => a + Object.values(get(map, h.number).segLapses).reduce((x, y) => x + y, 0), 0)
  if (shortClean >= 2 && longLapses >= 3) {
    out.push({ text: `${child.name} يحفظ الأحاديث القصيرة بسهولة ويحتاج إلى مزيد من التدريب على ربط مقاطع الأحاديث الطويلة.`, evidence: `${ar(shortClean)} أحاديث قصيرة دون تعثر · ${ar(longLapses)} تعثرات في مقاطع الأحاديث الطويلة` })
  }

  const reviews = Object.values(map ?? {}).flatMap((p) => p.retention.reviews).filter((r) => r.at >= now - 30 * DAY)
  if (reviews.length >= 3) {
    const strong = reviews.filter((r) => r.result === 'easy' || r.result === 'good').length
    out.push(strong / reviews.length >= 0.7
      ? { text: 'المراجعات الأخيرة تدل على تثبيت جيد لما حُفظ.', evidence: `${ar(strong)} من ${ar(reviews.length)} مراجعات بتذكر جيد` }
      : { text: 'بعض المحفوظات يحتاج إلى مراجعة أقرب. جلسة مراجعة قصيرة مع أحد الوالدين تساعد.', evidence: `${ar(reviews.length - strong)} من ${ar(reviews.length)} مراجعات احتاجت مساعدة` })
  }

  const needsMeaning = HADITHS.filter((h) => isMemorized(get(map, h.number)) && !isUnderstood(get(map, h.number)))
  if (needsMeaning.length) out.push({ text: `${hadithCount(needsMeaning.length)} محفوظة ولم يُقيَّم فهمها بعد. حوار قصير عن المعنى يكمل الصورة.`, evidence: needsMeaning.map((h) => `الحديث ${ar(h.number)}`).join('، ') })

  return out
}

export interface WeekSummary { days: { date: number; events: number; planned: boolean }[]; activeDays: number; plannedDays: number; steps: number; games: number; reviews: number; recitations: number; family: number }
export function weekSummary(child: ChildProfile, activity: ActivityEvent[], now: number): WeekSummary {
  const mine = activity.filter((a) => a.childId === child.id)
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = startOfDay(now) - (6 - i) * DAY
    return { date, events: mine.filter((a) => a.at >= date && a.at < date + DAY).length, planned: child.plan.days.includes(new Date(date).getDay()) }
  })
  const week = mine.filter((a) => a.at >= days[0].date)
  const n = (t: ActivityEvent['type']) => week.filter((a) => a.type === t).length
  return { days, activeDays: days.filter((d) => d.events > 0).length, plannedDays: days.filter((d) => d.planned).length, steps: n('step'), games: n('game'), reviews: n('review'), recitations: n('recite'), family: n('family') + n('verify') + n('test') }
}

/** Discussion prompts for the family, taken from the most recently learned hadiths. */
export function discussionTopics(map: ProgressMap | undefined): { hadith: number; title: string; prompts: string[]; fromLesson: boolean }[] {
  return HADITHS.filter((h) => isStarted(get(map, h.number)))
    .sort((a, b) => (get(map, b.number).startedAt ?? 0) - (get(map, a.number).startedAt ?? 0))
    .slice(0, 3)
    .map((h) => ({
      hadith: h.number,
      title: h.title,
      fromLesson: !!h.education,
      prompts: h.education?.discussion ?? ['هل تستطيع أن تخبرنا عن معنى هذا الحديث بكلماتك؟', 'اختر موقفًا من يومك تستطيع فيه تطبيق ما تعلمته.'],
    }))
}
