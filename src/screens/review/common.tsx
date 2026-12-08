import type { HadithProgress, ProgressMap } from '@/domain/types'
import { HADITHS, type Hadith } from '@/content'
import { get, isMemorized } from '@/engines/progress'
import { INTERVALS } from '@/engines/srs'
import { ar, cn } from '@/lib/util'

/** When the child first showed this hadith from memory (best evidence available in the record). */
export const memorizedAt = (p: HadithProgress): number =>
  p.attempts.find((a) => a.selfRating !== 'some' || a.status === 'approved')?.at ?? p.parent.at ?? p.completedAt ?? p.startedAt ?? 0

export const memorizedHadiths = (map: ProgressMap | undefined): Hadith[] => HADITHS.filter((h) => isMemorized(get(map, h.number)))
export const rungOf = (p: HadithProgress) => Math.min(INTERVALS.length - 1, Math.max(0, p.retention.intervalIndex))

/** Seven small steps showing where a hadith stands on the review ladder. Filled steps + a label, not colour alone. */
export function Rungs({ index, className, moved }: { index: number; className?: string; moved?: number }) {
  const at = Math.min(INTERVALS.length - 1, Math.max(0, index))
  return (
    <span className={cn('inline-flex items-end gap-[3px]', className)} role="img" aria-label={`درجة التثبيت ${ar(at + 1)} من ${ar(INTERVALS.length)}: مراجعة كل ${ar(INTERVALS[at])} يوم`}>
      {INTERVALS.map((_, i) => (
        <span key={i} className={cn('w-[7px] rounded-sm transition-all', i <= at ? 'bg-emerald' : 'bg-forest/15', i === at && 'ring-2 ring-sun', moved === i && 'bg-sun')} style={{ height: 6 + i * 3 }} />
      ))}
    </span>
  )
}
