import type { DimLevel, HadithProgress, HadithStatus, LearningPlan, ProgressMap, StepId } from '@/domain/types'
import { HADITHS, type Hadith } from '@/content'

export const emptyProgress = (): HadithProgress => ({
  steps: {},
  segLevel: {},
  segLapses: {},
  memorization: 'none',
  understanding: { attempts: 0, best: 0, passed: false, errors: [] },
  application: { scenarioPassed: false, challengeDone: false },
  retention: { intervalIndex: -1, dueAt: null, reviews: [], lapses: 0 },
  attempts: [],
  parent: { verified: false },
  favorite: false,
})

export const STEPS: { id: StepId; label: string; verb: string }[] = [
  { id: 'discover', label: 'أكتشف', verb: 'سؤال يفتح الباب' },
  { id: 'listen', label: 'أستمع', verb: 'أسمع الحديث وأتابع' },
  { id: 'memorize', label: 'أحفظ', verb: 'مقطعًا بعد مقطع' },
  { id: 'understand', label: 'أفهم', verb: 'المعنى والكلمات' },
  { id: 'story', label: 'أعيش القصة', verb: 'موقف وقرار' },
  { id: 'play', label: 'ألعب وأختبر نفسي', verb: 'تحدي المحطة' },
  { id: 'apply', label: 'أعمل بما تعلمت', verb: 'سُنّتي اليوم' },
  { id: 'recite', label: 'أُسمّع', verb: 'أثبت حفظي' },
]
export const MEMORY_LEVELS = [
  'أقرأ النص كاملًا',
  'أستمع وأردد',
  'أحفظ المقاطع',
  'أكمل الكلمات الناقصة',
  'أتذكر من الكلمة الأولى',
  'أسمّع بأقل مساعدة',
  'أسمّع دون نص',
]

export const get = (map: ProgressMap | undefined, n: number): HadithProgress => map?.[n] ?? emptyProgress()
export const isStarted = (p: HadithProgress) => !!p.startedAt
export const isMemorized = (p: HadithProgress) => p.memorization === 'self' || p.memorization === 'parent'
/** The app can only assess understanding where a reviewed quiz exists; otherwise the parent does. */
export const isUnderstood = (p: HadithProgress) => p.understanding.passed || p.parent.understanding === 'shown'
export const isApplied = (p: HadithProgress, h: Hadith) => p.application.challengeDone && (p.application.scenarioPassed || h.applyQuiz.length === 0)
export const isReviewed = (p: HadithProgress) => p.retention.reviews.length > 0
export const isDue = (p: HadithProgress, now: number) => isMemorized(p) && p.retention.dueAt !== null && p.retention.dueAt <= now
export const stepsDone = (p: HadithProgress) => STEPS.filter((s) => p.steps[s.id]).length
export const nextStep = (p: HadithProgress): StepId | null => STEPS.find((s) => !p.steps[s.id])?.id ?? null

/** What still stands between this hadith and "مكتمل" under the family's plan. */
export function remaining(p: HadithProgress, plan: LearningPlan, h: Hadith): string[] {
  const r = plan.requirements
  const out: string[] = []
  if (r.journey && stepsDone(p) < STEPS.length) out.push('إكمال خطوات المحطة')
  if (r.memorization && !isMemorized(p)) out.push('إثبات الحفظ')
  if (r.understanding && !isUnderstood(p)) out.push(h.meaningQuiz.length ? 'اجتياز مسابقة المعاني' : 'تأكيد الفهم مع الوالدين')
  if (r.application && !isApplied(p, h)) out.push('إتمام نشاط التطبيق')
  if (r.review && !isReviewed(p)) out.push('مراجعة واحدة بعد الحفظ')
  if (r.parentVerification && !p.parent.verified) out.push('اعتماد الوالدين')
  return out
}
export const isComplete = (p: HadithProgress, plan: LearningPlan, h: Hadith) => isStarted(p) && remaining(p, plan, h).length === 0

export function statusOf(p: HadithProgress, plan: LearningPlan, h: Hadith, now: number): HadithStatus {
  if (!isStarted(p)) return 'not-started'
  if (isDue(p, now)) return 'needs-review'
  if (isComplete(p, plan, h)) return p.parent.verified ? 'parent-verified' : 'complete'
  if (isMemorized(p)) return isUnderstood(p) ? 'understood' : 'memorized'
  if (p.memorization === 'learning' || p.steps.memorize) return 'memorizing'
  return 'learning'
}

export const STATUS_META: Record<HadithStatus, { label: string; tone: string; fill: string; ring: string }> = {
  'not-started': { label: 'لم يبدأ', tone: 'text-ink-soft', fill: '#fffdf7', ring: '#d9d3c0' },
  learning: { label: 'قيد التعلم', tone: 'text-sky-900', fill: '#d8eefa', ring: '#83c5e8' },
  memorizing: { label: 'قيد الحفظ', tone: 'text-amber-900', fill: '#fdf0cc', ring: '#f3c969' },
  memorized: { label: 'تم الحفظ', tone: 'text-emerald-deep', fill: '#dff1ea', ring: '#38947c' },
  understood: { label: 'تم الفهم', tone: 'text-emerald-deep', fill: '#c9e9dd', ring: '#38947c' },
  'needs-review': { label: 'يحتاج إلى مراجعة', tone: 'text-coral-deep', fill: '#fde3dc', ring: '#ef927e' },
  complete: { label: 'مكتمل', tone: 'text-white', fill: '#38947c', ring: '#174c40' },
  'parent-verified': { label: 'معتمد من الوالدين', tone: 'text-forest', fill: '#f3c969', ring: '#174c40' },
}

export interface Dims { memorization: DimLevel; understanding: DimLevel; application: DimLevel; retention: DimLevel }
export function dims(p: HadithProgress, h: Hadith, now: number): Dims {
  return {
    memorization: p.memorization === 'parent' ? 'verified' : p.memorization === 'self' ? 'done' : p.memorization === 'learning' ? 'partial' : 'none',
    understanding: p.parent.understanding === 'shown' ? 'verified' : p.understanding.passed ? 'done' : p.understanding.attempts > 0 ? 'partial' : 'none',
    application: isApplied(p, h) ? 'done' : p.application.challengeDone || p.application.scenarioPassed ? 'partial' : 'none',
    retention: isDue(p, now) ? 'due' : p.retention.reviews.length >= 3 ? 'verified' : p.retention.reviews.length > 0 ? 'done' : p.retention.dueAt ? 'partial' : 'none',
  }
}
export const DIM_LABEL = { memorization: 'الحفظ', understanding: 'الفهم', application: 'التطبيق', retention: 'التثبيت' } as const
export const DIM_LEVEL_LABEL: Record<DimLevel, string> = { none: 'لم يُقيَّم بعد', partial: 'في الطريق', done: 'تحقق', verified: 'موثّق', due: 'حان وقت المراجعة' }

export interface Counts { started: number; memorized: number; understood: number; complete: number; verified: number; due: number; reviews: number }
export function counts(map: ProgressMap | undefined, plan: LearningPlan, now: number): Counts {
  const c: Counts = { started: 0, memorized: 0, understood: 0, complete: 0, verified: 0, due: 0, reviews: 0 }
  for (const h of HADITHS) {
    const p = get(map, h.number)
    if (isStarted(p)) c.started++
    if (isMemorized(p)) c.memorized++
    if (isUnderstood(p)) c.understood++
    if (isComplete(p, plan, h)) c.complete++
    if (p.parent.verified) c.verified++
    if (isDue(p, now)) c.due++
    c.reviews += p.retention.reviews.length
  }
  return c
}
/** The station the path points to next: the first hadith that is not yet complete. */
export function nextHadith(map: ProgressMap | undefined, plan: LearningPlan): number {
  return HADITHS.find((h) => !isComplete(get(map, h.number), plan, h))?.number ?? 42
}
export const allComplete = (map: ProgressMap | undefined, plan: LearningPlan) => HADITHS.every((h) => isComplete(get(map, h.number), plan, h))
