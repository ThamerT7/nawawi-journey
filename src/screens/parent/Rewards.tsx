import { useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BadgeCheck, HandHeart, PackageCheck, Pencil, Plus, Trash2 } from 'lucide-react'
import type { RewardMilestone, RewardState } from '@/domain/types'
import { grandPrize, milestoneProgress, newMilestone, REWARD_STATE_LABEL, sortMilestones } from '@/engines/rewards'
import { useStore } from '@/store'
import { Chest } from '@/art/Chest'
import { MilestoneForm, RewardImage } from '@/ui/MilestoneForm'
import { Button, Empty, Notice, ProgressBar, Sheet } from '@/ui/kit'
import { R } from '@/routes'
import { ar, cn, fmtDate, hadithCount } from '@/lib/util'
import { ChildTabs, NoChild, PScreen, Panel, useFamily } from './common'

const STATE_STYLE: Record<RewardState, string> = {
  locked: 'bg-cream-deep text-ink-soft',
  near: 'bg-[#fdf0cc] text-[#8a6410]',
  ready: 'bg-sun text-forest',
  approved: 'bg-emerald text-white',
  delivered: 'bg-forest text-sun',
}
export function StateChip({ state }: { state: RewardState }) {
  return <span className={cn('inline-flex min-h-7 items-center rounded-full px-2.5 text-[0.7rem] font-bold', STATE_STYLE[state])}>{REWARD_STATE_LABEL[state]}</span>
}
const requirementText = (m: RewardMilestone) => [m.requires.memorized && 'الحفظ', m.requires.understood && 'الفهم', m.requires.reviewed && 'مراجعة واحدة', m.requires.parentVerified && 'اعتماد الوالدين'].filter(Boolean).join(' + ') || 'لم تُحدَّد شروط'

/** All milestones and the grand prize for the active child. */
export function Rewards() {
  const nav = useNavigate()
  const { child, map, milestones } = useFamily()
  const approve = useStore((s) => s.approveMilestone)
  const deliver = useStore((s) => s.deliverMilestone)
  if (!child) return <NoChild />
  const sorted = sortMilestones(milestones)
  const grand = grandPrize(milestones)
  const anyEarned = sorted.some((m) => m.earnedAt && !m.deliveredAt)

  return (
    <PScreen title="المكافآت والمحطات" subtitle={`رحلة ${child.name} · ${ar(sorted.length)} محطات`} right={<button onClick={() => nav(R.p.reward('new'))} aria-label="محطة جديدة" className="grid size-11 place-items-center rounded-full bg-sun text-forest"><Plus size={22} /></button>}>
      <ChildTabs className="mb-3" />
      {anyEarned && (
        <div className="mb-3 flex gap-3 rounded-3xl bg-mint p-4 text-forest">
          <HandHeart size={22} className="mt-0.5 shrink-0 text-emerald" aria-hidden />
          <p className="text-sm leading-relaxed">أتم {child.name} ما اتفقتما عليه. الوفاء بالوعد في وقته يعلّمه أن الجهد يُقدَّر وأن الكلمة تُحترم.</p>
        </div>
      )}
      {sorted.length === 0 && <Empty title="لا توجد محطات بعد" art={<Chest state="near" size={84} />}>أنشئ أول محطة إنجاز واتفق مع طفلك على مكافأتها.</Empty>}

      <ul className="space-y-3">
        {sorted.map((m) => {
          const mp = milestoneProgress(m, map)
          return (
            <li key={m.id} className={cn('rounded-3xl bg-paper p-3 shadow-card', m.isGrand && 'ring-2 ring-sun')}>
              <div className="flex gap-3">
                <div className="w-24 shrink-0"><RewardImage m={m} rounded="rounded-2xl" /></div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 truncate font-display text-base font-bold leading-tight text-forest">{m.rewardName || 'مكافأة لم تُسمَّ بعد'}</p>
                    <StateChip state={mp.state} />
                  </div>
                  <p className="mt-0.5 text-xs text-ink-soft">{m.isGrand ? 'الجائزة الكبرى' : m.title} · بعد {hadithCount(m.requiredCount)}</p>
                  <p className="text-[0.7rem] text-ink-soft">يُحتسب الحديث عند: {requirementText(m)}</p>
                  <ProgressBar value={mp.ratio} className="mt-2 h-2" tone={m.isGrand ? 'forest' : 'sun'} label={`تقدم ${m.rewardName}`} />
                  <p className="mt-1 text-[0.7rem] text-ink-soft">{m.earnedAt ? `استحقها في ${fmtDate(m.earnedAt)}` : `${ar(mp.count)} من ${ar(mp.needed)}${mp.specificMissing.length ? ` · بقي من الأحاديث المحددة: ${mp.specificMissing.map((x) => ar(x)).join('، ')}` : ''}`}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {mp.state === 'ready' && <Button size="sm" icon={<BadgeCheck size={16} />} onClick={() => approve(m.id)}>اعتمد المكافأة</Button>}
                {mp.state === 'approved' && <Button size="sm" tone="sun" icon={<PackageCheck size={16} />} onClick={() => deliver(m.id)}>سُلِّمت للطفل</Button>}
                {mp.state === 'delivered' && m.deliveredAt && <span className="flex min-h-10 items-center text-xs font-semibold text-emerald-deep">سُلِّمت في {fmtDate(m.deliveredAt)}</span>}
                <Button size="sm" tone="cream" flat icon={<Pencil size={15} />} onClick={() => nav(R.p.reward(m.id))} className="ms-auto">تعديل</Button>
              </div>
            </li>
          )
        })}
      </ul>

      <div className="mt-4 grid gap-2">
        <Button tone="forest" icon={<Plus size={18} />} onClick={() => nav(R.p.reward('new'))}>محطة إنجاز جديدة</Button>
        {!grand && <Button tone="sun" onClick={() => nav(`${R.p.reward('new')}?grand=1`)}>حدِّد الجائزة الكبرى</Button>}
      </div>
      <p className="mt-4 px-1 text-xs leading-relaxed text-ink-soft">أنت من يحدد عدد المحطات ومواضعها وشروطها، ولا ترتبط بعوالم الخريطة السبعة. المكافآت تحتفي بالجهد والتعلّم، ولا تقيس منزلة الطفل عند الله. التطبيق لا يشتري شيئًا ولا يرتبط بأي متجر، والمكافأة المستحقة لا تُسحب إن احتاج الطفل إلى مراجعة لاحقًا.</p>
    </PScreen>
  )
}

/** Create or edit one milestone, approve it, and record delivery. */
export function RewardEditor() {
  const nav = useNavigate()
  const { id } = useParams()
  const [params] = useSearchParams()
  const { child, map, milestones } = useFamily()
  const upsert = useStore((s) => s.upsertMilestone)
  const remove = useStore((s) => s.deleteMilestone)
  const approve = useStore((s) => s.approveMilestone)
  const deliver = useStore((s) => s.deliverMilestone)
  const isNew = id === 'new'
  const stored = milestones.find((m) => m.id === id)
  const [draft, setDraft] = useState<RewardMilestone | null>(() => {
    if (!isNew) return stored ?? null
    const grand = params.get('grand') === '1'
    const taken = new Set(milestones.map((m) => m.requiredCount))
    const next = [6, 12, 18, 24, 30, 36].find((c) => !taken.has(c)) ?? 6
    return grand
      ? newMilestone({ isGrand: true, requiredCount: 42, title: 'ختام الطريق', celebration: 'stars', requires: { memorized: true, understood: true, reviewed: true, parentVerified: false } })
      : newMilestone({ requiredCount: next, title: '' })
  })
  const [confirm, setConfirm] = useState(false)
  if (!child) return <NoChild />
  if (!draft) return <Navigate to={R.p.rewards} replace />

  const live = stored ?? draft
  const mp = milestoneProgress(live, map)
  const anyRequirement = Object.values(draft.requires).some(Boolean)
  const valid = draft.rewardName.trim().length > 0 && anyRequirement
  const save = () => { upsert({ ...draft, ...(stored ? { earnedAt: stored.earnedAt, approvedAt: stored.approvedAt, deliveredAt: stored.deliveredAt, celebratedAt: stored.celebratedAt } : {}), title: draft.title.trim() || (draft.isGrand ? 'ختام الطريق' : `بعد ${hadithCount(draft.requiredCount)}`), rewardName: draft.rewardName.trim() }); nav(R.p.rewards) }

  return (
    <PScreen
      title={isNew ? (draft.isGrand ? 'الجائزة الكبرى' : 'محطة جديدة') : draft.isGrand ? 'الجائزة الكبرى' : 'تعديل المحطة'}
      subtitle={`رحلة ${child.name}`}
      back={R.p.rewards}
      footer={<Button block size="lg" tone="forest" disabled={!valid} onClick={save}>{isNew ? 'أضف إلى الطريق' : 'احفظ التعديلات'}</Button>}
    >
      {!isNew && stored && (
        <Panel title="حالة المكافأة" action={<StateChip state={mp.state} />}>
          <div className="flex items-center gap-3">
            <Chest state={mp.state} size={60} grand={stored.isGrand} />
            <div className="min-w-0 flex-1 text-sm text-forest">
              {mp.state === 'locked' || mp.state === 'near' ? <p>أتم {child.name} {ar(mp.count)} من {ar(mp.needed)}. {mp.remaining ? `بقي ${hadithCount(mp.remaining)}.` : ''}</p> : null}
              {mp.state === 'ready' && <p>اكتملت الشروط في {fmtDate(stored.earnedAt as number)}. اعتمدها لتُفتح لطفلك مع رسالتك.</p>}
              {mp.state === 'approved' && <p>معتمدة. حين تسلّمها لطفلك سجّل ذلك ليكتمل العهد.</p>}
              {mp.state === 'delivered' && stored.deliveredAt && <p>سُلِّمت في {fmtDate(stored.deliveredAt)}. وفاء جميل بالوعد.</p>}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {mp.state === 'ready' && <Button size="sm" icon={<BadgeCheck size={16} />} onClick={() => approve(stored.id)}>اعتمد المكافأة</Button>}
            {mp.state === 'approved' && <Button size="sm" tone="sun" icon={<PackageCheck size={16} />} onClick={() => deliver(stored.id)}>سُلِّمت للطفل</Button>}
          </div>
        </Panel>
      )}

      {draft.isGrand && <Notice kind="verified" title="الجائزة الكبرى تظهر عند قمة الرحلة" className="mb-3">صورتها واسمها ورسالتك تظهر لطفلك على الخريطة وفي شاشة الجائزة الكبرى.</Notice>}
      <MilestoneForm value={draft} onChange={setDraft} />
      {!anyRequirement && <p className="mt-2 text-xs text-coral-deep">اختر شرطًا واحدًا على الأقل ليُحتسب الحديث.</p>}
      {stored?.earnedAt && <p className="mt-3 text-xs leading-relaxed text-ink-soft">هذه المكافأة مستحقة، وتعديل شروطها لا يسحبها من طفلك.</p>}

      {!isNew && stored && (
        <div className="mt-5">
          {stored.earnedAt
            ? <p className="rounded-2xl bg-mint/60 p-3 text-xs leading-relaxed text-ink-soft">المكافأة المستحقة لا تُحذف، حفاظًا على ما وُعد به الطفل.</p>
            : <Button tone="ghost" className="text-coral-deep" icon={<Trash2 size={18} />} onClick={() => setConfirm(true)}>احذف هذه المحطة</Button>}
        </div>
      )}
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="حذف المحطة؟">
        <p className="mb-4 text-sm leading-relaxed text-ink-soft">ستُزال «{draft.rewardName || draft.title}» من طريق {child.name}. إن كانت ضمن عهد الطريق فاتفقا على التغيير معًا.</p>
        <div className="flex gap-2 pb-2"><Button tone="cream" className="flex-1" onClick={() => setConfirm(false)}>تراجع</Button><Button tone="coral" className="flex-1" onClick={() => { remove(draft.id); nav(R.p.rewards) }}>احذف</Button></div>
      </Sheet>
    </PScreen>
  )
}
