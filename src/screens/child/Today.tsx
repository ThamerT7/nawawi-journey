import { Navigate, useNavigate } from 'react-router-dom'
import { Check, ChevronLeft, Clock } from 'lucide-react'
import { useActiveChild, useNow, useProgressMap, useStore } from '@/store'
import { buildDailySession } from '@/engines/daily'
import { recommend } from '@/engines/adaptive'
import { R } from '@/routes'
import { WEEKDAYS, ar, cn, countOf, startOfDay } from '@/lib/util'
import { GuideSays } from '@/art/Guide'
import { Button, Card, ProgressBar, Screen, SectionTitle } from '@/ui/kit'
import { GUIDE_SAY } from '@/content/speech-static'

/** «رحلتي اليوم» — a short personal session sized to the family's daily time. */
export function TodayScreen() {
  const nav = useNavigate()
  const child = useActiveChild()
  const map = useProgressMap()
  const now = useNow()
  const activity = useStore((s) => s.activity)
  if (!child) return <Navigate to={R.map} replace />
  const { tasks, minutes, budget } = buildDailySession(child, map, now)
  const today = activity.filter((a) => a.childId === child.id && a.at >= startOfDay(now))
  const doneToday = today.length
  const planned = child.plan.days.includes(new Date(now).getDay())
  const tips = recommend(child, map, now).filter((r) => r.kind === 'segment' || r.kind === 'understand' || r.kind === 'parent').slice(0, 2)
  const young = child.age <= 8
  return (
    <Screen back={R.map} title="رحلتي اليوم" subtitle={`${WEEKDAYS[new Date(now).getDay()]} · ${ar(budget)} دقائق اتفقنا عليها`}>
      <GuideSays mood={doneToday >= 3 ? 'cheer' : 'wave'} className="mt-1" say={doneToday >= 3 ? GUIDE_SAY.todayEnough : planned ? GUIDE_SAY.todayPlanned : GUIDE_SAY.todayFree}>
        {doneToday >= 3 ? `ما شاء الله يا ${child.name}! أنجزت اليوم ${countOf(doneToday, 'خطوة', 'خطوتين', 'خطوات')}. يكفي هذا لليوم إن أحببت.` : planned ? `أهلًا ${child.name}! اخترت لك خطوات قصيرة تناسب وقتك اليوم.` : `اليوم ليس من أيام خطتك يا ${child.name}، لكن الطريق مفتوح إن أحببت خطوة صغيرة.`}
      </GuideSays>

      <Card className="mt-2">
        <div className="flex items-center justify-between text-sm font-semibold text-forest">
          <span className="flex items-center gap-1.5"><Clock size={15} />جلسة اليوم نحو {ar(minutes)} دقائق</span>
          <span className="text-ink-soft">{doneToday ? `${countOf(doneToday, 'خطوة', 'خطوتان', 'خطوات')} اليوم` : 'لم تبدأ بعد'}</span>
        </div>
        <ProgressBar value={Math.min(1, doneToday / Math.max(1, tasks.length + doneToday))} className="mt-2" label="تقدم جلسة اليوم" />
      </Card>

      <SectionTitle hint={young ? 'اجلس مع أحد والديك وابدآ معًا' : 'ابدأ من الأعلى، وتوقف متى شئت'}>خطوات اليوم</SectionTitle>
      <ol className="space-y-2">
        {tasks.map((t, i) => (
          <li key={t.id}>
            <button onClick={() => nav(t.to)} className={cn('flex w-full items-center gap-3 rounded-3xl bg-paper p-3 text-start shadow-card transition active:scale-[0.99]', i === 0 && 'ring-2 ring-sun')}>
              <span className={cn('grid size-11 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold', i === 0 ? 'bg-sun text-forest' : 'bg-mint text-forest')}>{t.done ? <Check size={20} /> : ar(i + 1)}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-base font-extrabold text-forest">{t.title}{t.optional && <span className="ms-2 rounded-full bg-lavender-soft px-2 py-0.5 text-[0.65rem] font-semibold text-[#5b4bb0]">اختياري</span>}</span>
                <span className="block text-xs text-ink-soft">{t.detail} · {ar(t.minutes)} د</span>
              </span>
              <ChevronLeft className="text-ink-soft" />
            </button>
          </li>
        ))}
      </ol>
      {tasks.length === 0 && <Card className="text-center text-sm text-ink-soft">لا خطوات جديدة الآن. زُر «زاد الطريق» لتثبيت ما حفظت.</Card>}

      {tips.length > 0 && (
        <>
          <SectionTitle hint="اقتراحات مبنية على ما فعلته في الأيام الماضية">يناسبك اليوم أيضًا</SectionTitle>
          <ul className="space-y-2">
            {tips.map((r) => (
              <li key={r.id}><Card onClick={() => nav(r.to)} className="p-3"><span className="block font-display font-extrabold text-forest">{r.title}</span><span className="block text-xs text-ink-soft">{r.reason}</span></Card></li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-5 text-center text-xs leading-relaxed text-ink-soft">القليل الدائم خير من الكثير المنقطع. إن فاتك يوم فلا شيء يضيع مما أنجزت.</p>
      {tasks[0] && <Button block size="lg" className="mt-3" onClick={() => nav(tasks[0].to)}>ابدأ الخطوة الأولى</Button>}
    </Screen>
  )
}
