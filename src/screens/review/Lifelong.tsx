import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, Infinity as InfinityIcon, Play } from 'lucide-react'
import { HADITHS, TOTAL } from '@/content'
import { allComplete, get, isMemorized } from '@/engines/progress'
import { INTERVALS, dueHadiths } from '@/engines/srs'
import { ar, cn, fmtDate, hadithCount, relDay } from '@/lib/util'
import { R } from '@/routes'
import { useActiveChild, useNow, useProgressMap } from '@/store'
import { Guide } from '@/art/Guide'
import { Button, Card, Screen, SectionTitle, Tag } from '@/ui/kit'
import { HadithIcon } from '@/ui/HadithIcon'
import { Rungs, rungOf } from './common'

/** رحلة العمر — the lifelong review journey. Always viewable; it becomes the main journey after graduation. */
export function LifelongScreen() {
  const child = useActiveChild()
  const map = useProgressMap()
  const now = useNow()
  const nav = useNavigate()
  if (!child) return <Navigate to={R.map} replace />

  const graduated = allComplete(map, child.plan)
  const due = dueHadiths(map, now)
  const memorized = HADITHS.filter((h) => isMemorized(get(map, h.number)))
    .sort((a, b) => rungOf(get(map, b.number)) - rungOf(get(map, a.number)) || (get(map, a.number).retention.dueAt ?? 0) - (get(map, b.number).retention.dueAt ?? 0))
  const waiting = HADITHS.filter((h) => !isMemorized(get(map, h.number)))
  const strong = memorized.filter((h) => rungOf(get(map, h.number)) >= 4).length

  return (
    <Screen title="رحلة العمر" subtitle="ما حفظناه يبقى معنا بالمراجعة" back tone="forest" bodyClassName="bg-cream rounded-t-[2rem] pt-4"
      header={
        <div className="relative px-5 pb-5 pt-1 text-cream">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            {[12, 30, 52, 70, 88].map((x, i) => <span key={x} className="absolute size-1.5 rounded-full bg-sun animate-twinkle" style={{ left: `${x}%`, top: `${10 + ((i * 37) % 60)}%`, animationDelay: `${i * 0.5}s` }} />)}
          </div>
          <div className="relative flex items-center gap-3">
            <Guide mood="wave" size={86} />
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex items-center gap-1.5 text-sun"><InfinityIcon size={18} aria-hidden /><span className="text-xs font-semibold">{graduated ? 'رحلة العمر مفتوحة' : 'تُفتح كاملة بعد ختام الطريق'}</span></div>
              <p className="text-[0.95rem] font-medium leading-relaxed">الطريق لا ينتهي عند الجائزة الكبرى. نراجع أحاديثنا على مهل، فتبقى معنا ونعمل بها العمر كله.</p>
            </div>
          </div>
          <div className="relative mt-4 grid grid-cols-3 gap-2 text-center">
            {[[memorized.length, 'محفوظ'], [strong, 'ثابت (٣٠ يومًا فأكثر)'], [due.length, 'حان موعده']].map(([v, l]) => (
              <div key={l as string} className="rounded-2xl bg-white/10 p-2.5"><div className="font-display text-2xl font-extrabold leading-none">{ar(v as number)}</div><div className="mt-1 text-[0.65rem] leading-tight text-cream/75">{l}</div></div>
            ))}
          </div>
        </div>
      }
      footer={memorized.length ? <Button block size="lg" tone="sun" icon={<Play size={20} fill="currentColor" className="-scale-x-100" />} onClick={() => nav(R.reviewRun())}>{due.length ? `ابدأ مراجعة اليوم (${hadithCount(due.length)})` : 'مراجعة اختيارية'}</Button> : undefined}
    >
      {!graduated && <div className="mb-3 flex justify-center"><Tag kind="placeholder">يمكنك تصفحها الآن، وتصبح طريقك الرئيس بعد التخرج</Tag></div>}

      {memorized.length > 0 ? (
        <>
          <SectionTitle hint="من الأثبت إلى الأحدث حفظًا">محفوظاتي ({ar(memorized.length)} من {ar(TOTAL)})</SectionTitle>
          <div className="space-y-2">
            {memorized.map((h, i) => {
              const p = get(map, h.number)
              const isDueNow = p.retention.dueAt !== null && p.retention.dueAt <= now
              return (
                <motion.div key={h.number} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }}>
                  <Card onClick={() => nav(R.reviewRun(h.number))} className="flex items-center gap-3 p-3">
                    <span className={cn('grid size-11 shrink-0 place-items-center rounded-2xl', isDueNow ? 'bg-[#fde3dc] text-coral-deep' : 'bg-mint text-emerald-deep')}><HadithIcon name={h.icon} size={20} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display font-bold text-forest">{ar(h.number)}. {h.title}</span>
                      <span className="block text-xs text-ink-soft">
                        {isDueNow ? <b className="text-coral-deep">حان موعد مراجعته</b> : p.retention.dueAt ? `المراجعة ${relDay(p.retention.dueAt, now)} · ${fmtDate(p.retention.dueAt)}` : 'لم يُجدول بعد'}
                      </span>
                    </span>
                    <span className="grid shrink-0 justify-items-center gap-1"><Rungs index={rungOf(p)} /><span className="text-[0.6rem] text-ink-soft">كل {ar(INTERVALS[rungOf(p)])} يوم</span></span>
                    <ChevronLeft size={16} className="shrink-0 text-ink-soft" aria-hidden />
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </>
      ) : (
        <p className="rounded-3xl bg-paper p-5 text-center text-sm leading-relaxed text-ink-soft shadow-card">حين تحفظ أول حديث يظهر هنا مع موعد مراجعته، ويبقى معك دائمًا.</p>
      )}

      {waiting.length > 0 && (
        <>
          <SectionTitle hint="تنضم إلى رحلة العمر حين تحفظها">على الطريق ({ar(waiting.length)})</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {waiting.map((h) => (
              <button key={h.number} onClick={() => nav(R.hadith(h.number))} aria-label={`الحديث ${ar(h.number)}: ${h.title}`} className="grid size-11 place-items-center rounded-full border-2 border-dashed border-forest/20 font-display text-sm font-bold text-ink-soft active:scale-95">{ar(h.number)}</button>
            ))}
          </div>
        </>
      )}
    </Screen>
  )
}
