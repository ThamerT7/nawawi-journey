import { Link, Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Brain, CalendarDays, ChevronLeft, Ear, HeartHandshake, Play, Target } from 'lucide-react'
import { HADITHS, hadith } from '@/content'
import { get } from '@/engines/progress'
import { INTERVALS, dueHadiths, upcomingReviews } from '@/engines/srs'
import { DAY, ar, cn, fmtDate, hadithCount, relDay } from '@/lib/util'
import { R } from '@/routes'
import { useActiveChild, useNow, useProgressMap } from '@/store'
import { Button, Card, Empty, Ring, Screen, SectionTitle } from '@/ui/kit'
import { HadithIcon } from '@/ui/HadithIcon'
import { Guide, GuideSays } from '@/art/Guide'
import { Rungs, memorizedAt, memorizedHadiths, rungOf } from './common'
import { GUIDE } from '@/content/speech-static'

/** زاد الطريق — the daily review home. */
export function ReviewHome() {
  const child = useActiveChild()
  const map = useProgressMap()
  const now = useNow()
  const nav = useNavigate()
  if (!child) return <Navigate to={R.map} replace />

  const memorized = memorizedHadiths(map)
  if (!memorized.length) {
    return (
      <Screen title="زاد الطريق" subtitle="نراجع قليلًا كل يوم فيبقى الحفظ معنا">
        <Empty title="زادك يبدأ مع أول حديث تحفظه" art={<Guide mood="think" size={130} float />}>
          حين تحفظ حديثًا يظهر هنا في موعده لنراجعه معًا: بعد يوم، ثم ثلاثة أيام، ثم أسبوع… حتى يثبت.
        </Empty>
        <Button block size="lg" tone="sun" onClick={() => nav(R.map)}>إلى الطريق</Button>
      </Screen>
    )
  }

  const due = dueHadiths(map, now)
  const upcoming = upcomingReviews(map, now)
  const totalReviews = memorized.reduce((a, h) => a + get(map, h.number).retention.reviews.length, 0)
  const onTime = memorized.length - due.length
  const recent = memorized.filter((h) => memorizedAt(get(map, h.number)) >= now - 7 * DAY).sort((a, b) => memorizedAt(get(map, b.number)) - memorizedAt(get(map, a.number)))
  const older = memorized.filter((h) => !recent.includes(h))
  const hard = HADITHS.flatMap((h) => Object.entries(get(map, h.number).segLapses).map(([seg, n]) => ({ h, seg: Number(seg), n })))
    .filter((x) => x.n > 0 && x.h.segments[x.seg])
    .sort((a, b) => b.n - a.n)
    .slice(0, 3)
  const target = due[0] ?? recent[0]?.number ?? memorized[0].number
  const ladder = INTERVALS.map((_, i) => memorized.filter((h) => rungOf(get(map, h.number)) === i).map((h) => h.number))

  return (
    <Screen title="زاد الطريق" subtitle="نراجع قليلًا كل يوم فيبقى الحفظ معنا">
      {/* today's session */}
      <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="relative overflow-hidden rounded-[2rem] bg-forest p-5 text-cream shadow-soft">
        <div className="pointer-events-none absolute -left-10 -top-10 size-40 rounded-full bg-emerald/40 blur-2xl" aria-hidden />
        <div className="relative flex items-center gap-4">
          <Ring value={memorized.length ? onTime / memorized.length : 0} size={76} stroke={8} color="#f3c969" track="rgb(255 248 233 / 0.18)">
            <span className="font-display text-xl font-extrabold">{ar(due.length)}</span>
          </Ring>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-cream/70">مراجعة اليوم</p>
            <p className="font-display text-xl font-extrabold leading-tight">{due.length ? `${hadithCount(due.length)} ${due.length === 1 ? 'ينتظرك' : due.length === 2 ? 'ينتظرانك' : 'تنتظرك'}` : 'كل شيء في موعده'}</p>
            <p className="mt-0.5 text-xs text-cream/70">
              {due.length ? `نحو ${ar(Math.max(2, due.length * 2))} دقائق` : upcoming[0] ? `أقرب مراجعة ${relDay(upcoming[0].dueAt, now)}` : 'أحسنت!'}
            </p>
          </div>
        </div>
        <Button block size="lg" tone="sun" className="relative mt-4" icon={<Play size={20} fill="currentColor" className="-scale-x-100" />} onClick={() => nav(R.reviewRun())}>
          {due.length ? 'ابدأ جلسة المراجعة' : 'مراجعة اختيارية'}
        </Button>
      </motion.div>

      <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-mint p-3 text-[0.82rem] leading-relaxed text-forest" role="note">
        <HeartHandshake size={18} className="mt-0.5 shrink-0 text-emerald-deep" aria-hidden />
        <p>إن فاتك يوم فلا بأس: لا يُمحى شيء مما تعلمته، وكنوزك التي كسبتها تبقى لك. نعود ونراجع بهدوء.</p>
      </div>

      {due.length > 0 && (
        <>
          <SectionTitle hint="حان موعدها في جدول التثبيت">أحاديث نراجعها الآن</SectionTitle>
          <div className="space-y-2">
            {due.map((n, i) => {
              const h = hadith(n)
              const p = get(map, n)
              return (
                <motion.div key={n} initial={{ x: 16, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.05 }}>
                  <Card onClick={() => nav(R.reviewRun(n))} className="flex items-center gap-3 p-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#fde3dc] text-coral-deep"><HadithIcon name={h.icon} size={22} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-display font-bold text-forest">{h.title}</span>
                      <span className="block text-xs text-ink-soft">الحديث {ar(n)} · {p.retention.reviews.length ? `رُوجع ${ar(p.retention.reviews.length)} ${p.retention.reviews.length === 1 ? 'مرة' : 'مرات'}` : 'أول مراجعة'}</span>
                    </span>
                    <Rungs index={rungOf(p)} />
                    <ChevronLeft size={18} className="shrink-0 text-ink-soft" aria-hidden />
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </>
      )}

      {hard.length > 0 && (
        <>
          <SectionTitle hint="مقاطع تعثّرت فيها أكثر من غيرها">مقاطع تحتاج عناية</SectionTitle>
          <div className="space-y-2">
            {hard.map(({ h, seg, n }) => (
              <Card key={`${h.number}-${seg}`} className="p-4">
                <p className="hadith text-xl text-forest">{h.segments[seg].text}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-xs text-ink-soft">من «{h.title}» · تعثّر {ar(n)} {n === 1 ? 'مرة' : 'مرات'}</span>
                  <Link to={`${R.step(h.number, 'memorize')}?focus=${seg}`} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-2xl bg-mint px-3 text-sm font-semibold text-forest active:scale-95"><Target size={16} aria-hidden />تمرين مركّز</Link>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      <SectionTitle hint={`على «${hadith(target).title}»`}>تمارين سريعة</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        <Card onClick={() => nav(R.game('listen', target))} className="bg-sky-soft p-4">
          <Ear size={26} className="text-[#2f7fa8]" aria-hidden />
          <p className="mt-2 font-display font-bold text-forest">استمع واختر</p>
          <p className="text-xs text-ink-soft">تمرين استماع قصير</p>
        </Card>
        <Card onClick={() => nav(R.game('memory', target))} className="bg-lavender-soft p-4">
          <Brain size={26} className="text-[#6f5fc0]" aria-hidden />
          <p className="mt-2 font-display font-bold text-forest">تحدي الذاكرة</p>
          <p className="text-xs text-ink-soft">أتذكر دون أن أنظر</p>
        </Card>
      </div>

      {/* the ladder */}
      <SectionTitle hint="كل مراجعة ناجحة تصعد بالحديث درجة، فيتباعد موعده">سلّم التثبيت</SectionTitle>
      <Card className="p-4">
        <div className="flex items-end gap-1.5" role="list">
          {INTERVALS.map((d, i) => (
            <div key={d} className="flex min-w-0 flex-1 flex-col items-center gap-1" role="listitem" aria-label={`كل ${ar(d)} يوم: ${hadithCount(ladder[i].length)}`}>
              <div className="flex min-h-7 flex-wrap-reverse justify-center gap-0.5">
                {ladder[i].slice(0, 3).map((n) => <span key={n} className="grid size-6 place-items-center rounded-full bg-sun text-[0.65rem] font-bold text-forest">{ar(n)}</span>)}
                {ladder[i].length > 3 && <span className="grid h-6 place-items-center rounded-full bg-sun/50 px-1 text-[0.6rem] font-bold text-forest">+{ar(ladder[i].length - 3)}</span>}
              </div>
              <motion.div initial={{ height: 0 }} animate={{ height: 14 + i * 9 }} transition={{ delay: i * 0.05, type: 'spring', stiffness: 140, damping: 18 }} className={cn('w-full rounded-t-xl', ladder[i].length ? 'bg-emerald' : 'bg-forest/10')} />
              <span className="font-display text-sm font-extrabold leading-none text-forest">{ar(d)}</span>
              <span className="text-[0.6rem] leading-none text-ink-soft">{d === 1 ? 'يوم' : d <= 10 ? 'أيام' : 'يومًا'}</span>
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-cream-deep pt-3 text-xs text-ink-soft">
          <span>أتممت <b className="font-display text-base text-forest">{ar(totalReviews)}</b> {totalReviews === 1 ? 'مراجعة' : 'مراجعات'}</span>
          <span><b className="font-display text-base text-forest">{ar(onTime)}</b> من {ar(memorized.length)} في موعدها</span>
        </div>
      </Card>

      {upcoming.length > 0 && (
        <>
          <SectionTitle hint="تتغير المواعيد بحسب تذكّرك">المواعيد القادمة</SectionTitle>
          <Card className="divide-y divide-cream-deep p-0">
            {upcoming.slice(0, 5).map(({ hadith: n, dueAt }) => (
              <div key={n} className="flex min-h-12 items-center gap-3 px-4 py-2">
                <CalendarDays size={16} className="shrink-0 text-emerald-deep" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-forest">{hadith(n).title}</span>
                <span className="shrink-0 text-xs text-ink-soft">{relDay(dueAt, now)} · {fmtDate(dueAt)}</span>
              </div>
            ))}
          </Card>
        </>
      )}

      {recent.length > 0 && (
        <>
          <SectionTitle hint="خلال الأيام السبعة الماضية">حفظتها حديثًا</SectionTitle>
          {strip(recent.map((h) => h.number))}
        </>
      )}
      {older.length > 0 && (
        <>
          <SectionTitle hint="تبقى معك بالمراجعة">محفوظاتي السابقة</SectionTitle>
          {strip(older.map((h) => h.number))}
        </>
      )}

      <GuideSays mood="happy" size={76} className="mt-5">{GUIDE.reviewGoal}</GuideSays>
      <Link to={R.lifelong} className="mt-1 flex min-h-12 items-center justify-center gap-1 text-sm font-semibold text-emerald-deep">رحلة العمر: كل محفوظاتي ومواعيدها <ChevronLeft size={16} aria-hidden /></Link>
    </Screen>
  )

  function strip(list: number[]) {
    return (
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {list.map((n) => {
          const h = hadith(n)
          const p = get(map, n)
          return (
            <button key={n} onClick={() => nav(R.reviewRun(n))} className="w-36 shrink-0 rounded-3xl bg-paper p-3 text-start shadow-card transition active:scale-[0.97]">
              <span className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-xl bg-mint text-emerald-deep"><HadithIcon name={h.icon} size={18} /></span>
                <Rungs index={rungOf(p)} />
              </span>
              <span className="mt-2 block truncate font-display text-sm font-bold text-forest">{h.title}</span>
              <span className="block text-[0.7rem] text-ink-soft">{p.retention.dueAt ? (p.retention.dueAt <= now ? 'حان الآن' : relDay(p.retention.dueAt, now)) : '—'}</span>
            </button>
          )
        })}
      </div>
    )
  }
}
