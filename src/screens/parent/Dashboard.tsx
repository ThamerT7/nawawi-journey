import { useNavigate } from 'react-router-dom'
import {
  BadgeCheck, BarChart3, BookOpenCheck, CalendarCheck, ClipboardCheck, Cog, FileText, Gift, Grid3x3, Headphones, HeartHandshake, Lightbulb, LogOut,
  MessagesSquare, PlugZap, ScrollText, Users,
} from 'lucide-react'
import { hadith, TOTAL, worldOf } from '@/content'
import { counts, nextHadith, get, remaining, statusOf } from '@/engines/progress'
import { discussionTopics, insights, recommend, weekSummary } from '@/engines/adaptive'
import { grandPrize, milestoneProgress, nextMilestone, REWARD_STATE_LABEL, sortMilestones } from '@/engines/rewards'
import { pendingAttempts, useStore } from '@/store'
import { Avatar } from '@/art/Avatar'
import { Chest } from '@/art/Chest'
import { Button, Chip, ProgressBar, Ring } from '@/ui/kit'
import { StatusBadge } from '@/ui/hadith'
import { RewardImage } from '@/ui/MilestoneForm'
import { R } from '@/routes'
import { AGE_BAND_LABEL, WEEKDAYS, ageBand, ar, cn, hadithCount, pct } from '@/lib/util'
import { ChildTabs, NavRow, NoChild, PScreen, Panel, useFamily, years } from './common'

function Tile({ value, label, tone }: { value: number; label: string; tone?: 'alert' }) {
  return (
    <div className={cn('rounded-2xl p-3 text-center', tone === 'alert' && value > 0 ? 'bg-[#fde3dc]' : 'bg-mint/60')}>
      <div className={cn('font-display text-2xl font-extrabold leading-none', tone === 'alert' && value > 0 ? 'text-coral-deep' : 'text-forest')}>{ar(value)}</div>
      <div className="mt-1 text-[0.7rem] font-medium leading-tight text-ink-soft">{label}</div>
    </div>
  )
}

export function Dashboard() {
  const nav = useNavigate()
  const { child, map, milestones, now, activity } = useFamily()
  const parentName = useStore((s) => s.parent.name)
  const lock = useStore((s) => s.lockParent)
  if (!child) return <NoChild />

  const c = counts(map, child.plan, now)
  const nextN = nextHadith(map, child.plan)
  const nextH = hadith(nextN)
  const nextP = get(map, nextN)
  const world = worldOf(nextN)
  const week = weekSummary(child, activity, now)
  const pending = pendingAttempts(map)
  const sorted = sortMilestones(milestones)
  const ready = sorted.filter((m) => milestoneProgress(m, map).state === 'ready')
  const toDeliver = sorted.filter((m) => milestoneProgress(m, map).state === 'approved')
  const nm = nextMilestone(milestones)
  const nmp = nm ? milestoneProgress(nm, map) : null
  const grand = grandPrize(milestones)
  const gp = grand ? milestoneProgress(grand, map) : null
  const ins = insights(child, map, activity, now)
  const recs = recommend(child, map, now)
  const topics = discussionTopics(map)
  const maxEvents = Math.max(1, ...week.days.map((d) => d.events))
  const exit = () => { lock(); nav(R.map) }

  return (
    <PScreen
      title={`أهلًا ${parentName}`}
      subtitle="حالة الرحلة في لمحة"
      back={false}
      right={<button onClick={exit} className="flex min-h-11 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-cream active:scale-95"><LogOut size={16} className="-scale-x-100" />العودة لوضع الطفل</button>}
    >
      <ChildTabs className="mb-3" />

      {/* ── Ten-second summary */}
      <section className="mb-3 rounded-3xl bg-forest p-4 text-cream shadow-card">
        <div className="flex items-center gap-4">
          <Ring value={c.complete / TOTAL} size={92} stroke={9} color="#f3c969" track="rgb(255 248 233 / 0.15)">
            <div className="text-center leading-none">
              <div className="font-display text-2xl font-extrabold">{ar(c.complete)}</div>
              <div className="mt-0.5 text-[0.62rem] text-cream/70">من {ar(TOTAL)}</div>
            </div>
          </Ring>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Avatar id={child.avatar} size={34} />
              <div className="min-w-0">
                <p className="truncate font-display text-lg font-extrabold leading-tight">{child.name}</p>
                <p className="text-[0.7rem] text-cream/70">{years(child.age)} · {AGE_BAND_LABEL[ageBand(child.age)]}</p>
              </div>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-cream/90">أكمل {hadithCount(c.complete)} وهو الآن في <b className="text-sun">{world.name}</b>.</p>
          </div>
        </div>
        <button onClick={() => nav(R.p.hadith(nextN))} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-white/10 p-3 text-start active:bg-white/15">
          <span className="font-display grid size-10 shrink-0 place-items-center rounded-xl bg-sun text-lg font-extrabold text-forest">{ar(nextN)}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[0.68rem] text-cream/70">المحطة الحالية</span>
            <span className="block truncate text-sm font-bold">{nextH.title}</span>
          </span>
          <StatusBadge status={statusOf(nextP, child.plan, nextH, now)} />
        </button>
      </section>

      {/* ── What needs the parent now */}
      {(pending.length > 0 || ready.length > 0 || toDeliver.length > 0) && (
        <section className="mb-3 space-y-2">
          {pending.length > 0 && (
            <div className="flex items-center gap-3 rounded-3xl bg-sun p-4 text-forest shadow-card">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-forest text-sun"><Headphones size={24} /></span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-base font-extrabold leading-tight">{pending.length === 1 ? 'تسميع واحد بانتظارك' : `${ar(pending.length)} تسميعات بانتظارك`}</p>
                <p className="truncate text-xs">{pending.slice(0, 2).map((x) => hadith(x.hadith).title).join(' · ')}</p>
              </div>
              <Button size="sm" tone="forest" onClick={() => nav(pending.length === 1 ? R.p.reviewAttempt(pending[0].hadith, pending[0].attempt.id) : R.p.reviews)}>استمع</Button>
            </div>
          )}
          {ready.map((m) => (
            <div key={m.id} className="flex items-center gap-3 rounded-3xl bg-paper p-3 shadow-card ring-2 ring-sun">
              <Chest state="ready" size={52} grand={m.isGrand} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-forest">أتم {child.name} شروط «{m.rewardName || m.title}»</p>
                <p className="text-xs text-ink-soft">المكافأة جاهزة لاعتمادك</p>
              </div>
              <Button size="sm" onClick={() => nav(R.p.reward(m.id))}>راجع</Button>
            </div>
          ))}
          {toDeliver.map((m) => (
            <div key={m.id} className="flex items-center gap-3 rounded-3xl bg-paper p-3 shadow-card">
              <Chest state="approved" size={52} grand={m.isGrand} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-forest">«{m.rewardName || m.title}» معتمدة</p>
                <p className="text-xs text-ink-soft">عند تسليمها لطفلك سجّل ذلك هنا</p>
              </div>
              <Button size="sm" tone="cream" onClick={() => nav(R.p.reward(m.id))}>فتح</Button>
            </div>
          ))}
        </section>
      )}

      {/* ── Counts */}
      <Panel title="أين وصل؟" action={<button onClick={() => nav(R.p.matrix)} className="flex min-h-9 items-center gap-1 rounded-full bg-mint px-3 text-xs font-semibold text-forest"><Grid3x3 size={14} />الجدول الكامل</button>}>
        <div className="grid grid-cols-3 gap-2">
          <Tile value={c.memorized} label="محفوظ" />
          <Tile value={c.understood} label="مفهوم" />
          <Tile value={c.complete} label="مكتمل" />
          <Tile value={c.verified} label="معتمد من الوالدين" />
          <Tile value={c.due} label="يحتاج مراجعة" tone="alert" />
          <Tile value={c.started - c.complete} label="قيد التعلم" />
        </div>
        {remaining(nextP, child.plan, nextH).length > 0 && nextP.startedAt && (
          <p className="mt-3 text-xs leading-relaxed text-ink-soft">بقي لإكمال «{nextH.title}»: {remaining(nextP, child.plan, nextH).join('، ')}.</p>
        )}
      </Panel>

      {/* ── Week */}
      <Panel title="هذا الأسبوع" hint={week.activeDays ? `تعلّم في ${ar(week.activeDays)} من آخر ٧ أيام` : 'لا نشاط مسجّل في آخر ٧ أيام'} action={<button onClick={() => nav(R.p.report)} className="flex min-h-9 items-center gap-1 rounded-full bg-mint px-3 text-xs font-semibold text-forest"><FileText size={14} />التقرير</button>}>
        <div className="flex h-24 items-end gap-2" role="img" aria-label={`نشاط آخر سبعة أيام: ${week.days.map((d) => `${WEEKDAYS[new Date(d.date).getDay()]} ${d.events}`).join('، ')}`}>
          {week.days.map((d) => (
            <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div className={cn('w-full rounded-lg', d.events ? 'bg-emerald' : 'border-2 border-dashed border-forest/15')} style={{ height: d.events ? `${Math.max(14, (d.events / maxEvents) * 100)}%` : 10 }} />
              <span className={cn('text-[0.62rem]', d.planned ? 'font-bold text-forest' : 'text-ink-soft/70')}>{WEEKDAYS[new Date(d.date).getDay()].replace('ال', '').slice(0, 3)}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[0.7rem] text-ink-soft">الأيام بالخط العريض هي أيام التعلّم في خطتكم. يوم بلا نشاط لا يمحو شيئًا مما تحقق.</p>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          {[[week.steps, 'خطوات تعلّم'], [week.recitations, 'تسميع'], [week.reviews, 'مراجعة'], [week.family, 'مشاركة أسرية']].map(([v, l]) => (
            <div key={l as string}><div className="font-display text-lg font-extrabold text-forest">{ar(v as number)}</div><div className="text-[0.65rem] text-ink-soft">{l}</div></div>
          ))}
        </div>
      </Panel>

      {/* ── Rewards */}
      {nm && nmp && (
        <Panel title="المحطة القادمة" action={<Chip>{REWARD_STATE_LABEL[nmp.state]}</Chip>}>
          <button onClick={() => nav(R.p.reward(nm.id))} className="flex w-full items-center gap-3 text-start">
            <div className="w-20 shrink-0"><RewardImage m={nm} rounded="rounded-2xl" /></div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-bold text-forest">{nm.rewardName || 'مكافأة لم تُسمَّ بعد'}</p>
              <p className="text-xs text-ink-soft">{nm.title} · {nmp.remaining ? `بقي ${hadithCount(nmp.remaining)}` : 'اكتملت الشروط'}</p>
              <ProgressBar value={nmp.ratio} className="mt-2" tone="sun" label="التقدم نحو المكافأة القادمة" />
              <p className="mt-1 text-[0.7rem] text-ink-soft">{ar(nmp.count)} من {ar(nmp.needed)}</p>
            </div>
          </button>
        </Panel>
      )}
      {grand && gp && grand.id !== nm?.id && (
        <Panel title="الجائزة الكبرى">
          <button onClick={() => nav(R.p.reward(grand.id))} className="flex w-full items-center gap-3 text-start">
            <Chest state={gp.state} size={56} grand />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-base font-bold text-forest">{grand.rewardName || 'لم تُحدَّد بعد'}</p>
              <ProgressBar value={gp.ratio} className="mt-2" tone="forest" label="التقدم نحو الجائزة الكبرى" />
              <p className="mt-1 text-[0.7rem] text-ink-soft">{gp.remaining ? `بقي ${hadithCount(gp.remaining)} · ${ar(pct(gp.count, gp.needed))}٪ من الطريق` : 'اكتملت الشروط'}</p>
            </div>
          </button>
        </Panel>
      )}
      {!grand && (
        <Panel title="الجائزة الكبرى" hint="لم تُحدَّد جائزة كبرى لهذه الرحلة بعد.">
          <Button size="sm" tone="sun" onClick={() => nav(`${R.p.reward('new')}?grand=1`)}>حدِّد الجائزة الكبرى</Button>
        </Panel>
      )}

      {/* ── Evidence-based insights */}
      <Panel title="ما تقوله البيانات" hint="كل ملاحظة هنا مبنية على ما سُجِّل فعلًا.">
        {ins.length === 0 ? (
          <p className="rounded-2xl bg-mint/50 p-3 text-sm leading-relaxed text-ink-soft">لا توجد بيانات كافية بعد لاستخلاص ملاحظات. ستظهر هنا بعد بضع جلسات تعلّم وتسميع ومراجعة.</p>
        ) : (
          <ul className="space-y-2">
            {ins.map((x, i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-mint/50 p-3">
                <Lightbulb size={18} className="mt-0.5 shrink-0 text-sun-deep" aria-hidden />
                <div>
                  <p className="text-sm font-medium leading-relaxed text-forest">{x.text}</p>
                  <p className="mt-1 text-[0.7rem] text-ink-soft">الدليل: {x.evidence}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {recs.length > 0 && (
        <Panel title="خطوات مقترحة" hint="ما يفيد طفلك الآن بحسب سجلّه.">
          <ul className="divide-y divide-cream-deep">
            {recs.slice(0, 4).map((r) => (
              <li key={r.id}>
                <button onClick={() => r.hadith && nav(R.p.hadith(r.hadith))} disabled={!r.hadith} className="flex w-full items-start gap-3 py-2.5 text-start disabled:cursor-default">
                  <BookOpenCheck size={18} className="mt-0.5 shrink-0 text-emerald" aria-hidden />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-forest">{r.title}</span>
                    <span className="block text-xs text-ink-soft">{r.reason}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {topics.length > 0 && (
        <Panel title="حديث على مائدة الأسرة" hint="أسئلة للنقاش من آخر ما تعلّمه طفلك." action={<button onClick={() => nav(R.p.family)} className="flex min-h-9 items-center gap-1 rounded-full bg-mint px-3 text-xs font-semibold text-forest"><HeartHandshake size={14} />الأسرة</button>}>
          <p className="text-xs font-semibold text-emerald-deep">الحديث {ar(topics[0].hadith)}: {topics[0].title}</p>
          <ul className="mt-1 space-y-1">
            {topics[0].prompts.slice(0, 2).map((q) => <li key={q} className="flex gap-2 text-sm leading-relaxed text-forest"><MessagesSquare size={15} className="mt-1 shrink-0 text-lavender" aria-hidden />{q}</li>)}
          </ul>
        </Panel>
      )}

      {/* ── Everything else */}
      <Panel title="إدارة الرحلة">
        <div className="-mx-2">
          <NavRow icon={<Headphones size={18} />} title="استمع واعتمد الحفظ" hint="تسجيلات طفلك بانتظار مراجعتك" to={R.p.reviews} badge={pending.length ? ar(pending.length) : 0} />
          <NavRow icon={<ClipboardCheck size={18} />} title="اختبر طفلك" hint="جلسة تسميع سريعة وجهًا لوجه" to={R.p.test} />
          <NavRow icon={<Grid3x3 size={18} />} title="جدول الأحاديث الـ٤٢" hint="الحفظ والفهم والتطبيق والتثبيت" to={R.p.matrix} />
          <NavRow icon={<Gift size={18} />} title="المكافآت والمحطات" hint="إنشاء واعتماد وتسليم" to={R.p.rewards} badge={ready.length ? ar(ready.length) : 0} />
          <NavRow icon={<ScrollText size={18} />} title="عهد الطريق" hint="اتفاق الأسرة على الأهداف والمكافآت" to={R.p.agreement} />
          <NavRow icon={<CalendarCheck size={18} />} title="خطة التعلّم" hint={`${ar(child.plan.dailyMinutes)} دقائق يوميًا · ${ar(child.plan.days.length)} أيام`} to={R.p.plan} />
          <NavRow icon={<HeartHandshake size={18} />} title="نتعلّم معًا" hint="نقاش وتحدٍّ عائلي ورسائل تشجيع" to={R.p.family} />
          <NavRow icon={<BarChart3 size={18} />} title="التقرير الأسبوعي" to={R.p.report} />
          <NavRow icon={<Users size={18} />} title="الأبناء" hint="ملفات مستقلة لكل طفل" to={R.p.children} />
          <NavRow icon={<Cog size={18} />} title="الخصوصية والإعدادات" to={R.p.settings} />
          <NavRow icon={<BadgeCheck size={18} />} title="المحتوى العلمي" hint="حالة التحقق والمراجعة" to={R.p.content} />
          <NavRow icon={<PlugZap size={18} />} title="ما يعمل وما ينتظر الربط" to={R.p.integrations} />
        </div>
      </Panel>
    </PScreen>
  )
}
