import type { ChildProfile, ProgressMap } from '@/domain/types'
import { hadith } from '@/content'
import { R } from '@/routes'
import { get, isMemorized, nextHadith } from './progress'
import { dueHadiths } from './srs'

export interface DailyTask { id: string; kind: 'review' | 'listen' | 'memorize' | 'understand' | 'game' | 'recite' | 'apply' | 'discover' | 'story'; title: string; detail: string; minutes: number; to: string; optional?: boolean; done: boolean }

/**
 * Builds «رحلتي اليوم» from the child's needs and the family's daily time budget.
 * Reviews come first, then the next piece of the current hadith; the list stops at the budget.
 */
export function buildDailySession(child: ChildProfile, map: ProgressMap | undefined, now: number): { tasks: DailyTask[]; minutes: number; budget: number } {
  const budget = child.plan.dailyMinutes
  const all: DailyTask[] = []
  const due = dueHadiths(map, now)
  if (due.length) all.push({ id: 'review', kind: 'review', title: `أراجع «${hadith(due[0]).title}»`, detail: due.length > 1 ? `و${due.length - 1} غيره في زاد الطريق` : 'تثبيت ما حفظته', minutes: 2, to: R.reviewRun(due[0]), done: false })

  const n = nextHadith(map, child.plan)
  const h = hadith(n)
  const p = get(map, n)
  const audioFirst = child.age <= 8 || child.reading === 'pre'
  const step = (id: DailyTask['kind'] & string, title: string, detail: string, minutes: number, stepId: Parameters<typeof R.step>[1], optional = false) =>
    all.push({ id: `${id}-${n}`, kind: id, title, detail, minutes, to: R.step(n, stepId), optional, done: !!p.steps[stepId] })

  step('discover', `أكتشف «${h.title}»`, 'سؤال يفتح الباب', 1, 'discover')
  step('listen', 'أستمع للحديث', audioFirst ? 'أسمع وأردد مع والدي' : 'أتابع النص مع الاستماع', 2, 'listen')
  step('memorize', h.sessions.length > 1 ? 'أحفظ مقطعًا جديدًا' : 'أحفظ الحديث', h.sessions.length > 1 ? `جلسة واحدة من ${h.sessions.length}` : 'مقطعًا بعد مقطع', audioFirst ? 3 : 4, 'memorize')
  step('understand', 'أفهم المعنى', 'شرح وكلمات', 2, 'understand')
  step('story', 'أعيش القصة', 'موقف وقرار', 2, 'story')
  step('game', 'ألعب وأختبر نفسي', 'تحدي المحطة', 3, 'play')
  step('apply', 'سُنّتي اليوم', 'نشاط عملي اختياري', 1, 'apply', true)
  if (!isMemorized(p)) step('recite', 'أسمّع ما حفظت', 'تسجيل قصير', 2, 'recite')

  const tasks: DailyTask[] = []
  let minutes = 0
  for (const t of all) {
    if (t.done) continue
    if (tasks.length >= 2 && minutes + t.minutes > budget) break
    tasks.push(t)
    minutes += t.minutes
  }
  return { tasks, minutes, budget }
}
