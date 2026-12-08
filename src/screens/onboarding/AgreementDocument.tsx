import { Check, PenLine } from 'lucide-react'
import type { Agreement, ChildProfile, RewardMilestone } from '@/domain/types'
import { sortMilestones } from '@/engines/rewards'
import { WEEKDAYS, ar, cn, fmtDateLong, hadithCount } from '@/lib/util'
import { Avatar } from '@/art/Avatar'
import { Logo } from '@/art/Logo'
import { RewardImage } from '@/ui/MilestoneForm'

function Seal({ label, name, signedAt, onSign, tone }: { label: string; name: string; signedAt: number | null; onSign?: () => void; tone: 'coral' | 'emerald' }) {
  const signed = !!signedAt
  return (
    <button type="button" disabled={signed || !onSign} onClick={onSign} className={cn('group grid flex-1 place-items-center gap-1 rounded-3xl border-2 border-dashed p-3 text-center transition', signed ? 'border-transparent bg-mint' : 'border-forest/25 bg-paper active:scale-[0.98]')} aria-label={signed ? `${label}: تم التوقيع` : `${label}: اضغط للتوقيع`}>
      <span className={cn('grid size-16 place-items-center rounded-full border-4 transition', signed ? (tone === 'coral' ? 'border-coral-deep bg-coral text-white' : 'border-forest bg-emerald text-white') : 'border-forest/15 text-forest/40 group-active:scale-90')}>
        {signed ? <Check size={30} strokeWidth={3} /> : <PenLine size={24} />}
      </span>
      <span className="font-display text-base font-extrabold text-forest">{name}</span>
      <span className="text-[0.68rem] text-ink-soft">{signed ? `${label} · ${fmtDateLong(signedAt!)}` : `${label}: اضغط هنا للموافقة`}</span>
    </button>
  )
}

/** «عهد الطريق» as a keepsake document: goals, daily commitment, milestones, grand prize, signatures. */
export function AgreementDocument({ child, agreement, milestones, parentName, onSign }: { child: Pick<ChildProfile, 'name' | 'avatar' | 'plan'>; agreement: Agreement; milestones: RewardMilestone[]; parentName: string; onSign?: (who: 'child' | 'parent') => void }) {
  const list = sortMilestones(milestones)
  const grand = list.find((m) => m.isGrand)
  return (
    <article className="grain relative overflow-hidden rounded-[2rem] border-[3px] border-sun-deep/50 bg-paper p-5 shadow-card">
      <div className="pointer-events-none absolute inset-2 rounded-[1.6rem] border border-dashed border-sun-deep/40" aria-hidden />
      <header className="relative text-center">
        <Logo size={84} className="mx-auto" />
        <h2 className="mt-1 font-display text-3xl font-extrabold text-forest">عهد الطريق</h2>
        <p className="text-sm text-ink-soft">اتفاق محبة وتشجيع بين {child.name} ووالديه</p>
        <div className="mx-auto mt-3 flex w-max items-center gap-2 rounded-full bg-mint py-1 pl-4 pr-1">
          <Avatar id={child.avatar} size={36} /><span className="font-display text-lg font-extrabold text-forest">{child.name}</span>
        </div>
      </header>

      <section className="relative mt-5">
        <h3 className="font-display text-lg font-extrabold text-forest">أهدافنا</h3>
        <ul className="mt-1 space-y-1">{agreement.goals.filter(Boolean).map((g, i) => <li key={i} className="flex items-start gap-2 text-[0.95rem] leading-relaxed text-ink"><span className="mt-2 size-2 shrink-0 rounded-full bg-sun-deep" />{g}</li>)}</ul>
      </section>

      <section className="relative mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-cream p-3"><p className="text-[0.68rem] font-semibold text-ink-soft">التزامنا اليومي</p><p className="font-display text-xl font-extrabold text-forest">{ar(child.plan.dailyMinutes)} دقائق</p></div>
        <div className="rounded-2xl bg-cream p-3"><p className="text-[0.68rem] font-semibold text-ink-soft">أيام التعلّم</p><p className="text-sm font-bold leading-snug text-forest">{child.plan.days.length === 7 ? 'كل يوم' : child.plan.days.map((d) => WEEKDAYS[d]).join('، ')}</p></div>
      </section>

      <section className="relative mt-4">
        <h3 className="font-display text-lg font-extrabold text-forest">محطات الإنجاز والمكافآت</h3>
        <ol className="mt-2 space-y-1.5">
          {list.filter((m) => !m.isGrand).map((m) => (
            <li key={m.id} className="flex items-center gap-2 rounded-2xl bg-cream px-3 py-2">
              <span className="grid h-8 min-w-12 place-items-center rounded-full bg-forest px-2 font-display text-sm font-extrabold text-sun">{ar(m.requiredCount)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold text-forest">{m.rewardName || m.title}</span><span className="block text-[0.68rem] text-ink-soft">بعد {hadithCount(m.requiredCount)}{m.requires.parentVerified ? ' معتمدة من الوالدين' : m.requires.understood ? ' محفوظة ومفهومة' : ' محفوظة'}</span></span>
            </li>
          ))}
        </ol>
      </section>

      {grand && (
        <section className="relative mt-4 overflow-hidden rounded-3xl bg-forest text-cream">
          <RewardImage m={grand} rounded="rounded-none" className="aspect-[16/9]" />
          <div className="p-3"><p className="text-xs font-semibold text-sun">الجائزة الكبرى عند ختام الطريق</p><p className="font-display text-xl font-extrabold">{grand.rewardName || 'نتفق عليها معًا'}</p></div>
        </section>
      )}

      <section className="relative mt-4 grid gap-2">
        <div className="rounded-2xl bg-[#fde3dc] p-3"><p className="text-[0.68rem] font-semibold text-coral-deep">وعد {child.name}</p><p className="text-[0.95rem] font-medium text-forest">{agreement.childPromise}</p></div>
        <div className="rounded-2xl bg-mint p-3"><p className="text-[0.68rem] font-semibold text-emerald-deep">وعد الوالدين</p><p className="text-[0.95rem] font-medium text-forest">{agreement.parentPromise}</p></div>
        {agreement.parentMessage && <blockquote className="rounded-2xl bg-lavender-soft p-3 text-[0.95rem] leading-relaxed text-forest">«{agreement.parentMessage}»</blockquote>}
      </section>

      <p className="relative mt-4 text-center text-xs leading-relaxed text-ink-soft">هذا العهد للتشجيع والفرح بالتعلّم. لا عقوبة فيه، وما يُنجَز يبقى محفوظًا، والمكافآت تحتفي بالجهد والتعلّم.</p>

      <footer className="relative mt-4 flex gap-2">
        <Seal label="توقيع الطفل" name={child.name} signedAt={agreement.childSignedAt} tone="coral" onSign={onSign && (() => onSign('child'))} />
        <Seal label="توقيع الوالدين" name={parentName} signedAt={agreement.parentSignedAt} tone="emerald" onSign={onSign && (() => onSign('parent'))} />
      </footer>
    </article>
  )
}
