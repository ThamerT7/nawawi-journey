import { Printer } from 'lucide-react'
import { HADITHS, TOTAL, hadith, worldOf } from '@/content'
import { counts, get, isMemorized, isUnderstood, nextHadith, statusOf, STATUS_META } from '@/engines/progress'
import { insights, weekSummary } from '@/engines/adaptive'
import { RESULT_META, dueHadiths, upcomingReviews } from '@/engines/srs'
import { milestoneProgress, nextMilestone } from '@/engines/rewards'
import { Logo } from '@/art/Logo'
import { Button } from '@/ui/kit'
import { DAY, WEEKDAYS, ar, cn, fmtDate, fmtDateLong, hadithCount, relDay } from '@/lib/util'
import { ChildTabs, NoChild, PScreen, Panel, useFamily } from './common'

/** Weekly learning report, built only from recorded activity. Printable. */
export function Report() {
  const { child, map, milestones, now, activity } = useFamily()
  if (!child) return <NoChild />
  const week = weekSummary(child, activity, now)
  const from = week.days[0].date
  const c = counts(map, child.plan, now)
  const mine = activity.filter((a) => a.childId === child.id && a.at >= from)
  const touched = [...new Set(mine.map((a) => a.hadith).filter((n): n is number => !!n))].sort((a, b) => a - b)
  const reviews = HADITHS.flatMap((h) => get(map, h.number).retention.reviews.filter((r) => r.at >= from).map((r) => ({ ...r, hadith: h.number }))).sort((a, b) => a.at - b.at)
  const memorizedThisWeek = touched.filter((n) => mine.some((a) => a.hadith === n && a.type === 'recite') && isMemorized(get(map, n)))
  const due = dueHadiths(map, now)
  const upcoming = upcomingReviews(map, now).filter((u) => u.dueAt <= now + 7 * DAY)
  const nm = nextMilestone(milestones)
  const nmp = nm ? milestoneProgress(nm, map) : null
  const ins = insights(child, map, activity, now)
  const nextN = nextHadith(map, child.plan)
  const family = mine.filter((a) => a.type === 'verify' || a.type === 'test' || a.type === 'family')
  const maxEvents = Math.max(1, ...week.days.map((d) => d.events))
  const empty = mine.length === 0

  return (
    <PScreen title="التقرير الأسبوعي" subtitle={`${fmtDate(from)} – ${fmtDate(now)}`} right={<button onClick={() => window.print()} aria-label="طباعة التقرير" className="grid size-11 place-items-center rounded-full bg-white/10 text-cream"><Printer size={20} /></button>} bodyClassName="print-area">
      <div className="no-print"><ChildTabs className="mb-3" /></div>

      <div className="mb-3 flex items-center gap-3 rounded-3xl bg-paper p-4 shadow-card">
        <Logo size={64} />
        <div className="min-w-0">
          <p className="font-display text-lg font-extrabold leading-tight text-forest">تقرير {child.name} الأسبوعي</p>
          <p className="text-xs text-ink-soft">طريق الأربعين النووية · {fmtDateLong(now)}</p>
        </div>
      </div>

      <Panel title="خلاصة الأسبوع">
        {empty ? <p className="text-sm leading-relaxed text-ink-soft">لم يُسجَّل نشاط خلال آخر سبعة أيام. لا بأس؛ ما تحقق من قبل محفوظ كما هو، والعودة تبدأ بجلسة قصيرة.</p> : (
          <p className="text-sm leading-relaxed text-forest">
            تعلّم {child.name} في {ar(week.activeDays)} من آخر ٧ أيام، وعمل على {hadithCount(touched.length)}
            {memorizedThisWeek.length ? `، وسمّع ${hadithCount(memorizedThisWeek.length)}` : ''}
            {week.reviews ? `، وأتم ${ar(week.reviews)} ${week.reviews === 1 ? 'مراجعة' : 'مراجعات'}` : ''}.
          </p>
        )}
        <div className="mt-3 flex h-20 items-end gap-2" role="img" aria-label="نشاط أيام الأسبوع">
          {week.days.map((d) => (
            <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div className={cn('w-full rounded-lg', d.events ? 'bg-emerald' : 'border-2 border-dashed border-forest/15')} style={{ height: d.events ? `${Math.max(14, (d.events / maxEvents) * 100)}%` : 10 }} />
              <span className={cn('text-[0.62rem]', d.planned ? 'font-bold text-forest' : 'text-ink-soft/70')}>{WEEKDAYS[new Date(d.date).getDay()].replace('ال', '').slice(0, 3)}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[[week.steps, 'خطوات تعلّم'], [week.games, 'ألعاب'], [week.recitations, 'تسميع'], [week.reviews, 'مراجعة']].map(([v, l]) => (
            <div key={l as string} className="rounded-2xl bg-mint/50 py-2"><div className="font-display text-lg font-extrabold text-forest">{ar(v as number)}</div><div className="text-[0.65rem] text-ink-soft">{l}</div></div>
          ))}
        </div>
      </Panel>

      <Panel title="الرحلة حتى اليوم" hint={`في ${worldOf(nextN).name} · المحطة الحالية: ${hadith(nextN).title}`}>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[[c.memorized, 'محفوظ'], [c.understood, 'مفهوم'], [c.complete, 'مكتمل'], [c.verified, 'معتمد']].map(([v, l]) => (
            <div key={l as string}><div className="font-display text-xl font-extrabold text-forest">{ar(v as number)}</div><div className="text-[0.65rem] text-ink-soft">{l} من {ar(TOTAL)}</div></div>
          ))}
        </div>
      </Panel>

      <Panel title="ما عمل عليه هذا الأسبوع">
        {touched.length === 0 ? <p className="text-sm text-ink-soft">لا شيء مسجّل.</p> : (
          <ul className="divide-y divide-cream-deep">
            {touched.map((n) => {
              const h = hadith(n)
              const p = get(map, n)
              const status = statusOf(p, child.plan, h, now)
              return (
                <li key={n} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0 truncate text-sm text-forest"><b className="font-display">{ar(n)}</b> · {h.title}</span>
                  <span className="shrink-0 text-xs text-ink-soft">{STATUS_META[status].label}{isMemorized(p) && !isUnderstood(p) ? ' · الفهم لم يُقيَّم' : ''}</span>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>

      <Panel title="التثبيت والمراجعة">
        {reviews.length === 0 ? <p className="text-sm text-ink-soft">لم تُسجَّل مراجعات هذا الأسبوع.</p> : (
          <ul className="space-y-1">
            {reviews.map((r, i) => <li key={i} className="flex items-center justify-between rounded-xl bg-mint/40 px-3 py-1.5 text-xs text-forest"><span>{fmtDate(r.at)} · الحديث {ar(r.hadith)}{r.by === 'parent' ? ' · مع الوالدين' : ''}</span><span className="font-semibold">{RESULT_META[r.result].label}</span></li>)}
          </ul>
        )}
        <p className="mt-2 text-xs leading-relaxed text-ink-soft">
          {due.length ? `${hadithCount(due.length)} حان وقت مراجعتها الآن. ` : 'لا مراجعات متأخرة. '}
          {upcoming.length ? `خلال الأسبوع القادم: ${upcoming.slice(0, 4).map((u) => `الحديث ${ar(u.hadith)} (${relDay(u.dueAt, now)})`).join('، ')}.` : ''}
        </p>
      </Panel>

      <Panel title="مشاركة الأسرة">
        <p className="text-sm leading-relaxed text-forest">{family.length ? `شاركتم ${child.name} ${ar(family.length)} ${family.length === 1 ? 'مرة' : 'مرات'} هذا الأسبوع بين استماع واختبار وتشجيع.` : 'لم تُسجَّل مشاركة أسرية هذا الأسبوع. خمس دقائق استماع تصنع فرقًا كبيرًا.'}</p>
      </Panel>

      {nm && nmp && (
        <Panel title="المحطة القادمة">
          <p className="text-sm text-forest">«{nm.rewardName || nm.title}»: {nmp.remaining ? `بقي ${hadithCount(nmp.remaining)} (${ar(nmp.count)} من ${ar(nmp.needed)})` : 'اكتملت شروطها'}.</p>
        </Panel>
      )}

      <Panel title="ملاحظات مبنية على البيانات">
        {ins.length === 0 ? <p className="text-sm text-ink-soft">لا توجد بيانات كافية بعد لاستخلاص ملاحظات.</p> : (
          <ul className="space-y-2">{ins.map((x, i) => <li key={i} className="text-sm leading-relaxed text-forest">• {x.text} <span className="text-xs text-ink-soft">({x.evidence})</span></li>)}</ul>
        )}
      </Panel>
      <p className="mb-3 px-1 text-[0.7rem] leading-relaxed text-ink-soft">هذا تقرير تعليمي عن الحفظ والفهم والمراجعة، وليس حكمًا على إيمان الطفل أو خُلقه. الأرقام من سجل هذا الجهاز فقط.</p>
      <div className="no-print"><Button block tone="forest" icon={<Printer size={18} />} onClick={() => window.print()}>اطبع التقرير أو احفظه PDF</Button></div>
    </PScreen>
  )
}
