import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { CalendarClock, Check, ChevronLeft } from 'lucide-react'
import { HADITHS, hadith } from '@/content'
import { useActiveChild, useHadithProgress, useMilestones, useNow, useProgressMap } from '@/store'
import { isComplete, isMemorized, nextHadith, remaining, statusOf } from '@/engines/progress'
import { milestoneProgress, nextMilestone, sortMilestones } from '@/engines/rewards'
import { R } from '@/routes'
import { ar, hadithCount, relDay } from '@/lib/util'
import { Chest } from '@/art/Chest'
import { Guide } from '@/art/Guide'
import { Confetti } from '@/ui/Confetti'
import { DimRow, StatusBadge } from '@/ui/hadith'
import { Button, Card, ProgressBar, Screen } from '@/ui/kit'

/** After reciting: what was achieved, what is still open, and how close the next reward is. */
export function HadithDone() {
  const { n } = useParams()
  const nav = useNavigate()
  const num = Number(n)
  const child = useActiveChild()
  const p = useHadithProgress(num)
  const map = useProgressMap()
  const milestones = useMilestones()
  const now = useNow()
  if (!child || !(num >= 1 && num <= HADITHS.length)) return <Navigate to={R.map} replace />
  const h = hadith(num)
  const complete = isComplete(p, child.plan, h)
  const left = remaining(p, child.plan, h)
  const celebrate = sortMilestones(milestones).find((m) => m.earnedAt && !m.celebratedAt)
  const upcoming = nextMilestone(milestones)
  const mp = upcoming ? milestoneProgress(upcoming, map) : null
  const next = nextHadith(map, child.plan)
  const pending = p.attempts.some((a) => a.status === 'pending')
  return (
    <Screen tone="forest" className="bg-gradient-to-b from-[#0b3129] via-forest to-forest" bodyClassName="relative overflow-x-hidden pt-[max(1.5rem,env(safe-area-inset-top))]">
      {complete && <Confetti kind="stars" count={26} />}
      <div className="grid place-items-center text-center">
        <div className="relative grid place-items-center">
          {(complete || isMemorized(p)) && <span className="rays absolute size-72" />}
          <span className="absolute size-40 rounded-full bg-[radial-gradient(closest-side,rgb(255_231_160/.5),transparent)]" />
          <Guide mood={complete || isMemorized(p) ? 'cheer' : 'happy'} size={130} float className="relative" />
        </div>
        <h1 className="relative mt-2 animate-pop font-display text-3xl font-extrabold text-cream">{complete ? 'أتممت المحطة!' : isMemorized(p) ? 'سمّعت الحديث!' : 'خطوة جميلة على الطريق'}</h1>
        <p className="mt-1 text-cream/80">الحديث {ar(num)} · {h.title}</p>
        <StatusBadge status={statusOf(p, child.plan, h, now)} className="mt-3" />
      </div>

      <Card className="mt-5">
        <div className="flex items-center justify-between"><p className="font-display font-extrabold text-forest">ما تحقق في هذه المحطة</p></div>
        <div className="mt-3 flex justify-center"><DimRow p={p} h={h} now={now} size={44} showLabel className="gap-4" /></div>
        {pending && <p className="mt-3 rounded-2xl bg-[#fdf0cc] p-3 text-sm font-medium text-[#8a6410]">أُرسل تسميعك إلى والديك. حين يستمعان ويعتمدان يظهر ذلك هنا.</p>}
        {left.length > 0 ? (
          <ul className="mt-3 space-y-1.5 border-t border-cream-deep pt-3 text-sm text-ink">
            <li className="font-semibold text-forest">بقي لإتمام المحطة:</li>
            {left.map((t) => <li key={t} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-sun-deep" />{t}</li>)}
          </ul>
        ) : (
          <p className="mt-3 flex items-center justify-center gap-1.5 border-t border-cream-deep pt-3 text-sm font-semibold text-emerald-deep"><Check size={16} />اكتملت كل متطلبات المحطة</p>
        )}
        {p.retention.dueAt && <p className="mt-3 flex items-center gap-2 text-sm text-ink-soft"><CalendarClock size={16} />موعد المراجعة الأولى: {relDay(p.retention.dueAt, now)}. المراجعة تجعل الحفظ يبقى.</p>}
      </Card>

      {celebrate ? (
        <button onClick={() => nav(R.reward(celebrate.id))} className="mt-3 flex w-full items-center gap-3 rounded-3xl bg-sun p-3 text-start active:scale-[0.99]">
          <Chest state="ready" size={56} />
          <span className="flex-1"><span className="block font-display text-lg font-extrabold text-forest">وصلت إلى كنز جديد!</span><span className="block text-sm font-medium text-forest/80">{celebrate.rewardName || celebrate.title}</span></span>
          <ChevronLeft className="text-forest" />
        </button>
      ) : upcoming && mp && (
        <Card className="mt-3" onClick={() => nav(R.reward(upcoming.id))}>
          <div className="flex items-center gap-3">
            <Chest state={mp.state} size={52} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display font-extrabold text-forest">المكافأة القادمة: {upcoming.rewardName || upcoming.title}</p>
              <ProgressBar value={mp.ratio} tone="sun" className="mt-1.5" label="التقدم نحو المكافأة" />
              <p className="mt-1 text-xs text-ink-soft">{mp.remaining > 0 ? `بقي ${hadithCount(mp.remaining)}` : 'تحققت الشروط'}</p>
            </div>
          </div>
        </Card>
      )}

      <div className="mt-5 grid gap-2">
        {next !== num && <Button tone="sun" size="lg" block onClick={() => nav(R.hadith(next))}>المحطة التالية: {hadith(next).title}</Button>}
        {left.length > 0 && <Button tone="cream" block onClick={() => nav(R.hadith(num))}>أكمل ما بقي في هذه المحطة</Button>}
        <Button tone="ghost" className="text-cream" block onClick={() => nav(R.map)}>العودة إلى الطريق</Button>
      </div>
    </Screen>
  )
}
