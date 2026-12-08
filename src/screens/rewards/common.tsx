import type { HadithProgress, LearningPlan, ProgressMap, RewardMilestone } from '@/domain/types'
import { HADITHS, type Hadith, type World } from '@/content'
import { get, isComplete, isMemorized, isReviewed, isUnderstood } from '@/engines/progress'
import { cn } from '@/lib/util'

export const REQ_LABEL: Record<keyof RewardMilestone['requires'], string> = {
  memorized: 'أحفظ الحديث',
  understood: 'أفهم معناه',
  reviewed: 'أراجعه مرة على الأقل',
  parentVerified: 'يعتمده أحد والديّ',
}

/** What one hadith still needs before it counts toward a milestone. */
export function hadithMissing(p: HadithProgress, req: RewardMilestone['requires'], h: Hadith): string[] {
  const out: string[] = []
  if (req.memorized && !isMemorized(p)) out.push('إثبات الحفظ')
  if (req.understood && !isUnderstood(p)) out.push(h.meaningQuiz.length ? 'مسابقة المعاني' : 'تأكيد الفهم مع الوالدين')
  if (req.reviewed && !isReviewed(p)) out.push('مراجعة واحدة')
  if (req.parentVerified && !p.parent.verified) out.push('اعتماد الوالدين')
  return out
}

/** Per-requirement counts across the collection, for "what remains" panels. */
export function requirementCounts(map: ProgressMap | undefined, req: RewardMilestone['requires']) {
  const ps = HADITHS.map((h) => get(map, h.number))
  return [
    req.memorized && { key: 'memorized', label: 'محفوظ', count: ps.filter(isMemorized).length },
    req.understood && { key: 'understood', label: 'مفهوم المعنى', count: ps.filter(isUnderstood).length },
    req.reviewed && { key: 'reviewed', label: 'رُوجع مرة على الأقل', count: ps.filter(isReviewed).length },
    req.parentVerified && { key: 'parentVerified', label: 'معتمد من الوالدين', count: ps.filter((p) => p.parent.verified).length },
  ].filter(Boolean) as { key: string; label: string; count: number }[]
}

export const worldHadiths = (w: World) => HADITHS.filter((h) => h.number >= w.from && h.number <= w.to)
export const worldComplete = (w: World, map: ProgressMap | undefined, plan: LearningPlan) => worldHadiths(w).every((h) => isComplete(get(map, h.number), plan, h))
export const worldDoneCount = (w: World, map: ProgressMap | undefined, plan: LearningPlan) => worldHadiths(w).filter((h) => isComplete(get(map, h.number), plan, h)).length

const GLYPH: Record<number, (c: string, d: string) => React.ReactNode> = {
  // بذرة البداية
  1: (c, d) => (<><path d="M32 46c-9 0-14-6-14-12 0-3 2-6 5-7 2 6 9 7 9 7s7-1 9-7c3 1 5 4 5 7 0 6-5 12-14 12z" fill={d} /><path d="M32 34V20" stroke={c} strokeWidth="3.5" strokeLinecap="round" /><path d="M32 24c-7 0-10-4-10-8 6-1 10 2 10 8zM32 21c6 0 9-3 9-7-5-1-9 2-9 7z" fill={c} /></>),
  // ورقة الاكتشاف
  2: (c, d) => (<><path d="M18 46C16 28 28 16 46 16c2 18-10 30-28 30z" fill={c} /><path d="M20 44L42 20M27 37h9M31 31h8M26 30v8" stroke={d} strokeWidth="2.6" strokeLinecap="round" fill="none" /></>),
  // صدفة الأخلاق
  3: (c, d) => (<><path d="M32 16c11 0 18 9 18 19 0 5-3 9-6 11H20c-3-2-6-6-6-11 0-10 7-19 18-19z" fill={c} /><path d="M32 46V18M32 46L21 22M32 46l11-24M32 46L16 32M32 46l16-14" stroke={d} strokeWidth="2.2" strokeLinecap="round" fill="none" /><rect x="22" y="44" width="20" height="6" rx="3" fill={d} /></>),
  // حجر المثابرة
  4: (c, d) => (<><path d="M22 16h20l10 13-20 21-20-21z" fill={c} /><path d="M12 29h40M22 16l10 13 10-13M32 29v21" stroke={d} strokeWidth="2.4" strokeLinejoin="round" fill="none" /></>),
  // مفتاح الحكمة
  5: (c, d) => (<><circle cx="24" cy="26" r="10" fill="none" stroke={c} strokeWidth="6" /><path d="M31 33l17 17M41 43l5-5M46 48l4-4" stroke={c} strokeWidth="6" strokeLinecap="round" /><circle cx="24" cy="26" r="3" fill={d} /></>),
  // زهرة الإحسان
  6: (c, d) => (<>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="32" cy="20" rx="7" ry="11" fill={c} transform={`rotate(${a} 32 32)`} />)}<circle cx="32" cy="32" r="7" fill={d} /></>),
  // نجمة القمة
  7: (c, d) => (<><path d="M32 12l5.6 12.4 13.4 1.5-10 9.2 2.8 13.3L32 41.6 20.2 48.4 23 35.1l-10-9.2 13.4-1.5z" fill={c} stroke={d} strokeWidth="2.4" strokeLinejoin="round" /></>),
}
const TREASURE_COLORS: Record<number, [string, string, string]> = {
  1: ['#dff1ea', '#5fb58d', '#8a6a4a'], 2: ['#d6efd9', '#2b7a65', '#174c40'], 3: ['#d8eefa', '#ef927e', '#c7614d'], 4: ['#ebe6fa', '#8f86c4', '#5b4bb0'],
  5: ['#fbe7c9', '#d9a63a', '#8a6410'], 6: ['#f3f8dc', '#ef927e', '#f3c969'], 7: ['#174c40', '#f3c969', '#b17f1f'],
}

/** Symbolic treasure of an adventure world. Collected = solid medallion; not yet = dashed outline silhouette. */
export function TreasureArt({ world, collected, size = 64, className }: { world: number; collected: boolean; size?: number; className?: string }) {
  const [bg, c, d] = TREASURE_COLORS[world] ?? TREASURE_COLORS[1]
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn('shrink-0', className)} aria-hidden>
      <circle cx="32" cy="32" r="30" fill={collected ? bg : '#fffdf7'} stroke={collected ? c : '#cbbf9f'} strokeWidth="2.5" strokeDasharray={collected ? undefined : '4 5'} />
      <g opacity={collected ? 1 : 0.35}>{GLYPH[world]?.(collected ? c : '#b9a88a', collected ? d : '#9a8a6e')}</g>
      {collected && <circle cx="50" cy="14" r="3" fill="#f3c969" className="animate-twinkle" />}
    </svg>
  )
}
