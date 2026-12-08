import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BadgeCheck, CircleDashed, Info } from 'lucide-react'
import type { DimLevel } from '@/domain/types'
import { HADITHS, WORLDS } from '@/content'
import { DIM_LABEL, DIM_LEVEL_LABEL, counts, dims, get, statusOf, type Dims } from '@/engines/progress'
import { DimDot, StatusIcon } from '@/ui/hadith'
import { Chip, Sheet } from '@/ui/kit'
import { R } from '@/routes'
import { ar, cn } from '@/lib/util'
import { ChildTabs, NoChild, PScreen, useFamily } from './common'

const COLS = Object.keys(DIM_LABEL) as (keyof Dims)[]
const LEVELS: DimLevel[] = ['none', 'partial', 'done', 'verified', 'due']

export function Verified({ on, size = 30 }: { on: boolean; size?: number }) {
  return on ? (
    <span className="grid place-items-center rounded-full bg-sun text-forest" style={{ width: size, height: size }} role="img" aria-label="معتمد من الوالدين"><BadgeCheck size={size * 0.62} /></span>
  ) : (
    <span className="grid place-items-center text-forest/25" style={{ width: size, height: size }} role="img" aria-label="لم يُعتمد بعد"><CircleDashed size={size * 0.72} /></span>
  )
}

/** The complete 42-hadith progress grid across the four learning dimensions and parental verification. */
export function Matrix() {
  const nav = useNavigate()
  const { child, map, now } = useFamily()
  const [world, setWorld] = useState(0)
  const [legend, setLegend] = useState(false)
  if (!child) return <NoChild />
  const list = HADITHS.filter((h) => !world || (h.number >= WORLDS[world - 1].from && h.number <= WORLDS[world - 1].to))
  const c = counts(map, child.plan, now)

  return (
    <PScreen
      title="جدول الأحاديث"
      subtitle={`${child.name} · ${ar(c.memorized)} محفوظ · ${ar(c.understood)} مفهوم · ${ar(c.verified)} معتمد`}
      right={<button onClick={() => setLegend(true)} aria-label="دليل الرموز" className="grid size-11 place-items-center rounded-full bg-white/10 text-cream"><Info size={20} /></button>}
      bodyClassName="px-3"
    >
      <ChildTabs className="mb-2" />
      <div className="no-scrollbar -mx-3 mb-3 flex gap-2 overflow-x-auto px-3">
        <Chip active={world === 0} onClick={() => setWorld(0)}>الكل</Chip>
        {WORLDS.map((w) => <Chip key={w.id} active={world === w.id} onClick={() => setWorld(w.id)}>{w.name}</Chip>)}
      </div>

      <div className="rounded-3xl bg-paper shadow-card" role="table" aria-label="تقدم الأحاديث">
        <div className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_repeat(5,2.35rem)] items-center gap-1 rounded-t-3xl bg-forest px-3 py-2 text-[0.62rem] font-semibold text-cream" role="row">
          <span role="columnheader">الحديث</span>
          {COLS.map((k) => <span key={k} role="columnheader" className="text-center">{DIM_LABEL[k]}</span>)}
          <span role="columnheader" className="text-center">الاعتماد</span>
        </div>
        {list.map((h, i) => {
          const p = get(map, h.number)
          const d = dims(p, h, now)
          const status = statusOf(p, child.plan, h, now)
          return (
            <button key={h.number} role="row" onClick={() => nav(R.p.hadith(h.number))} className={cn('grid min-h-14 w-full grid-cols-[minmax(0,1fr)_repeat(5,2.35rem)] items-center gap-1 px-3 py-2 text-start transition active:bg-mint/60', i % 2 === 1 && 'bg-cream/50', i === list.length - 1 && 'rounded-b-3xl')}>
              <span role="cell" className="flex min-w-0 items-center gap-2">
                <span className="font-display w-6 shrink-0 text-center text-base font-extrabold text-forest">{ar(h.number)}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.82rem] font-semibold text-forest">{h.title}</span>
                  <span className="flex items-center gap-1 text-[0.65rem] text-ink-soft"><StatusIcon status={status} size={10} />{{ 'not-started': 'لم يبدأ', learning: 'قيد التعلم', memorizing: 'قيد الحفظ', memorized: 'تم الحفظ', understood: 'تم الفهم', 'needs-review': 'يحتاج مراجعة', complete: 'مكتمل', 'parent-verified': 'معتمد' }[status]}</span>
                </span>
              </span>
              {COLS.map((k) => <span key={k} role="cell" className="grid place-items-center"><DimDot dim={k} level={d[k]} size={28} /></span>)}
              <span role="cell" className="grid place-items-center"><Verified on={p.parent.verified} size={28} /></span>
            </button>
          )
        })}
      </div>
      <p className="mt-3 px-1 text-xs leading-relaxed text-ink-soft">اضغط على أي حديث لمراجعة تاريخه ومحاولاته وجدول مراجعته. الخانة المنقّطة تعني أن المهارة لم تُقيَّم بعد، لا أنها ضعيفة.</p>

      <Sheet open={legend} onClose={() => setLegend(false)} title="دليل الرموز">
        <p className="mb-3 text-sm leading-relaxed text-ink-soft">كل حديث يُتابَع في أربعة أبعاد مستقلة، إضافة إلى اعتماد الوالدين. الحالة تُعرف بالشكل والحدّ لا باللون وحده.</p>
        <div className="space-y-2 pb-2">
          {LEVELS.map((l) => (
            <div key={l} className="flex items-center gap-3 rounded-2xl bg-paper p-3">
              <DimDot dim="memorization" level={l} />
              <div>
                <p className="text-sm font-bold text-forest">{DIM_LEVEL_LABEL[l]}</p>
                <p className="text-xs text-ink-soft">{{ none: 'لا يوجد دليل مسجّل بعد', partial: 'بدأ العمل عليه ولم يكتمل', done: 'تحقق داخل التطبيق', verified: 'موثّق باعتماد الوالدين أو بمراجعات متكررة', due: 'حان موعد مراجعته في جدول التثبيت' }[l]}</p>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-3 rounded-2xl bg-paper p-3"><Verified on /><div><p className="text-sm font-bold text-forest">معتمد من الوالدين</p><p className="text-xs text-ink-soft">استمعتَ لطفلك أو اختبرته واعتمدت حفظه</p></div></div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            {COLS.map((k) => <div key={k} className="flex items-center gap-2 rounded-2xl bg-mint/60 p-2"><DimDot dim={k} level="done" size={26} /><span className="text-xs font-semibold text-forest">{DIM_LABEL[k]}</span></div>)}
          </div>
        </div>
      </Sheet>
    </PScreen>
  )
}
