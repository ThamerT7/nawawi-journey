import type { HadithProgress, ProgressMap, ReviewResult } from '@/domain/types'
import { DAY, ar, startOfDay } from '@/lib/util'
import { isMemorized } from './progress'

/** Starting review ladder, in days. Each recall moves the hadith up or down this ladder. */
export const INTERVALS = [1, 3, 7, 14, 30, 60, 90]

export const RESULT_META: Record<ReviewResult, { label: string; hint: string }> = {
  easy: { label: 'تذكرته بسهولة', hint: 'يتباعد موعد المراجعة أكثر' },
  good: { label: 'تذكرته', hint: 'ينتقل للموعد التالي' },
  hard: { label: 'تذكرته بصعوبة', hint: 'يبقى على الموعد نفسه' },
  forgot: { label: 'احتجت مساعدة', hint: 'نراجعه قريبًا' },
}

export function firstSchedule(now: number): HadithProgress['retention'] {
  return { intervalIndex: 0, dueAt: startOfDay(now) + INTERVALS[0] * DAY, reviews: [], lapses: 0 }
}

export function schedule(ret: HadithProgress['retention'], result: ReviewResult, by: 'child' | 'parent', now: number): HadithProgress['retention'] {
  const i = Math.max(0, ret.intervalIndex)
  const next = result === 'easy' ? i + 2 : result === 'good' ? i + 1 : result === 'hard' ? i : i - 2
  const intervalIndex = Math.min(INTERVALS.length - 1, Math.max(0, next))
  return {
    intervalIndex,
    dueAt: startOfDay(now) + INTERVALS[intervalIndex] * DAY,
    reviews: [...ret.reviews, { at: now, result, by }],
    lapses: ret.lapses + (result === 'forgot' ? 1 : 0),
  }
}

export const dueHadiths = (map: ProgressMap | undefined, now: number): number[] =>
  Object.entries(map ?? {})
    .filter(([, p]) => isMemorized(p) && p.retention.dueAt !== null && p.retention.dueAt <= now)
    .sort((a, b) => (a[1].retention.dueAt ?? 0) - (b[1].retention.dueAt ?? 0))
    .map(([n]) => Number(n))

export const upcomingReviews = (map: ProgressMap | undefined, now: number): { hadith: number; dueAt: number }[] =>
  Object.entries(map ?? {})
    .filter(([, p]) => isMemorized(p) && p.retention.dueAt !== null && p.retention.dueAt > now)
    .map(([n, p]) => ({ hadith: Number(n), dueAt: p.retention.dueAt as number }))
    .sort((a, b) => a.dueAt - b.dueAt)

export function intervalLabel(i: number) {
  if (i < 0) return '—'
  const d = INTERVALS[Math.min(i, INTERVALS.length - 1)]
  return d === 1 ? 'كل يوم' : d <= 10 ? `كل ${ar(d)} أيام` : `كل ${ar(d)} يومًا`
}
