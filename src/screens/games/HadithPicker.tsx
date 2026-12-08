import { useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import { HADITHS, type Hadith } from '@/content'
import { get, isStarted, nextHadith, statusOf } from '@/engines/progress'
import { useActiveChild, useNow, useProgressMap } from '@/store'
import { Button, Notice, Tag } from '@/ui/kit'
import { StatusBadge } from '@/ui/hadith'
import { HadithIcon } from '@/ui/HadithIcon'
import { ar } from '@/lib/util'
import type { GameDef } from './catalog'

/** Chooses the hadith a game is played on. Lesson games offer only hadiths that have a lesson. */
export function HadithPicker({ game, onPick }: { game: Pick<GameDef, 'needs' | 'name'>; onPick: (n: number) => void }) {
  const child = useActiveChild()
  const map = useProgressMap()
  const now = useNow()
  const [all, setAll] = useState(false)
  if (!child) return null
  const next = nextHadith(map, child.plan)
  const lesson = game.needs === 'lesson'
  const mine = HADITHS.filter((h) => isStarted(get(map, h.number)) || h.number === next)
  const list: Hadith[] = lesson ? HADITHS.filter((h) => h.education) : all || mine.length === 0 ? HADITHS : mine

  return (
    <div className="space-y-2.5 pb-2">
      {lesson && <Notice kind="demo" title="ألعاب المعنى متاحة لثلاثة أحاديث الآن">بقية الأحاديث تُضاف بعد إعداد شرحها ومراجعته علميًا.</Notice>}
      {list.map((h) => (
        <button key={h.number} onClick={() => onPick(h.number)} className="flex min-h-16 w-full items-center gap-3 rounded-2xl bg-paper px-3 py-2 text-start shadow-card transition active:scale-[0.985]">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-mint font-display text-lg font-extrabold text-forest">{ar(h.number)}</span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 font-display font-bold text-forest"><HadithIcon name={h.icon} size={16} className="shrink-0 text-emerald-deep" /><span className="truncate">{h.title}</span></span>
            <span className="mt-1 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={statusOf(get(map, h.number), child.plan, h, now)} />
              {lesson && <Tag kind="demo">درس تجريبي</Tag>}
              {!lesson && h.number === next && <span className="text-[0.7rem] font-semibold text-sun-deep">محطتي الحالية</span>}
            </span>
          </span>
          <ChevronLeft size={18} className="shrink-0 text-ink-soft" aria-hidden />
        </button>
      ))}
      {!lesson && !all && mine.length > 0 && mine.length < HADITHS.length && (
        <Button tone="cream" block flat onClick={() => setAll(true)}>عرض كل المحطات</Button>
      )}
    </div>
  )
}
