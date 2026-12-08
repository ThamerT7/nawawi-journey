import { useNavigate } from 'react-router-dom'
import { CheckCircle2, CircleDashed, Plus, ScrollText, X } from 'lucide-react'
import { sortMilestones } from '@/engines/rewards'
import { useAgreement, useStore } from '@/store'
import { Button, Field, Notice, TextArea, TextInput } from '@/ui/kit'
import { R } from '@/routes'
import { ar, fmtDate, hadithCount } from '@/lib/util'
import { ChildTabs, NoChild, PScreen, Panel, useFamily } from './common'

/** Parent side of «عهد الطريق»: wording, promises, and the parent's signature. */
export function AgreementEditor() {
  const nav = useNavigate()
  const { child, milestones } = useFamily()
  const agreement = useAgreement()
  const save = useStore((s) => s.saveAgreement)
  const sign = useStore((s) => s.signAgreement)
  if (!child) return <NoChild />
  const a = agreement ?? { goals: [], childPromise: '', parentPromise: '', parentMessage: '', childSignedAt: null, parentSignedAt: null }
  const setGoal = (i: number, v: string) => save({ goals: a.goals.map((g, k) => (k === i ? v : g)) })
  const sorted = sortMilestones(milestones)

  return (
    <PScreen title="عهد الطريق" subtitle={`اتفاق الأسرة مع ${child.name}`}>
      <ChildTabs className="mb-3" />
      <Notice kind="verified" title="اتفاق مشجّع، لا عقد" className="mb-3">اجلسا معًا واكتبا العهد بكلماتكما. العهد وعد متبادل بالاجتهاد والتشجيع، وليس وسيلة للعقاب أو الضغط.</Notice>

      <Panel title="التوقيعات">
        <div className="grid grid-cols-2 gap-2">
          {[['الوالدان', a.parentSignedAt], [child.name, a.childSignedAt]].map(([who, at]) => (
            <div key={who as string} className="flex items-center gap-2 rounded-2xl bg-mint/50 p-3">
              {at ? <CheckCircle2 size={20} className="shrink-0 text-emerald" aria-hidden /> : <CircleDashed size={20} className="shrink-0 text-forest/30" aria-hidden />}
              <div className="min-w-0"><p className="truncate text-sm font-bold text-forest">{who}</p><p className="text-[0.7rem] text-ink-soft">{at ? `وقّع في ${fmtDate(at as number)}` : 'لم يوقّع بعد'}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-3 grid gap-2">
          {!a.parentSignedAt && <Button tone="forest" onClick={() => sign('parent')}>أوقّع على العهد</Button>}
          <Button tone={a.childSignedAt ? 'cream' : 'sun'} icon={<ScrollText size={18} />} onClick={() => nav(R.agreement)}>{a.childSignedAt ? 'اعرض وثيقة العهد' : `افتح الوثيقة ليوقّع ${child.name}`}</Button>
        </div>
      </Panel>

      <Panel title="أهدافنا" hint="أهداف شخصية يتفق عليها الطفل ووالداه.">
        <div className="space-y-2">
          {a.goals.map((g, i) => (
            <div key={i} className="flex items-center gap-2">
              <TextInput value={g} onChange={(e) => setGoal(i, e.target.value)} aria-label={`الهدف ${ar(i + 1)}`} placeholder="هدف نتفق عليه" />
              <button onClick={() => save({ goals: a.goals.filter((_, k) => k !== i) })} aria-label="حذف الهدف" className="grid size-11 shrink-0 place-items-center rounded-full bg-cream-deep text-ink-soft"><X size={18} /></button>
            </div>
          ))}
        </div>
        <Button size="sm" tone="cream" flat className="mt-2" icon={<Plus size={16} />} onClick={() => save({ goals: [...a.goals, ''] })}>أضف هدفًا</Button>
      </Panel>

      <Panel title="الوعدان">
        <Field label={`وعد ${child.name}`}><TextArea value={a.childPromise} onChange={(e) => save({ childPromise: e.target.value })} placeholder="أبذل جهدي وأراجع ما حفظت" /></Field>
        <Field label="وعد الوالدين"><TextArea value={a.parentPromise} onChange={(e) => save({ parentPromise: e.target.value })} placeholder="نشجعك ونستمع لك ونفي بما اتفقنا عليه" /></Field>
        <Field label="رسالة تشجيع من القلب" hint="تظهر في وثيقة العهد."><TextArea value={a.parentMessage} onChange={(e) => save({ parentMessage: e.target.value })} placeholder="يا بطل، هذا عهد بيننا…" /></Field>
      </Panel>

      <Panel title="الالتزام اليومي" action={<Button size="sm" tone="cream" flat onClick={() => nav(R.p.plan)}>تعديل الخطة</Button>}>
        <p className="text-sm text-forest">{ar(child.plan.dailyMinutes)} دقائق في اليوم، {ar(child.plan.days.length)} أيام في الأسبوع.</p>
      </Panel>

      <Panel title="المحطات والمكافآت المتفق عليها" action={<Button size="sm" tone="cream" flat onClick={() => nav(R.p.rewards)}>تعديل</Button>}>
        {sorted.length === 0 ? <p className="text-sm text-ink-soft">لم تُضف محطات بعد.</p> : (
          <ul className="divide-y divide-cream-deep">
            {sorted.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="min-w-0 truncate text-forest">{m.isGrand ? 'الجائزة الكبرى: ' : ''}{m.rewardName || 'لم تُسمَّ بعد'}</span>
                <span className="shrink-0 text-xs text-ink-soft">{m.earnedAt ? 'استُحقت' : `بعد ${hadithCount(m.requiredCount)}`}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <p className="px-1 text-xs leading-relaxed text-ink-soft">التعديلات تُحفظ مباشرة. إن غيّرتما شيئًا بعد التوقيع فليكن ذلك باتفاقكما معًا.</p>
    </PScreen>
  )
}
