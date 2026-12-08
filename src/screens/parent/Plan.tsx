import { useState } from 'react'
import type { LearningPlan } from '@/domain/types'
import { useStore } from '@/store'
import { Notice, Segmented, Stepper, Toggle } from '@/ui/kit'
import { WEEKDAYS, ar, cn } from '@/lib/util'
import { ChildTabs, NoChild, PScreen, Panel, useFamily } from './common'

const PACE: { value: LearningPlan['pace']; label: string }[] = [{ value: 'gentle', label: 'هادئة' }, { value: 'steady', label: 'متوازنة' }, { value: 'fast', label: 'نشيطة' }]
const PACE_NOTE: Record<LearningPlan['pace'], string> = { gentle: 'مقطع صغير كل جلسة ومراجعة أكثر.', steady: 'توازن بين الجديد والمراجعة.', fast: 'جديد أكثر لمن يحفظ بسهولة، مع بقاء المراجعة.' }
const PRESETS = [5, 10, 15, 20]

/** Learning plan: time, days, pace, what counts as memorized, and what "complete" requires. */
export function Plan() {
  const { child } = useFamily()
  const update = useStore((s) => s.updateChild)
  const [custom, setCustom] = useState(false)
  if (!child) return <NoChild />
  const plan = child.plan
  const set = (patch: Partial<LearningPlan>) => update(child.id, { plan: patch })
  const req = (k: keyof LearningPlan['requirements'], v: boolean) => set({ requirements: { ...plan.requirements, [k]: v } })
  const isCustom = custom || !PRESETS.includes(plan.dailyMinutes)

  return (
    <PScreen title="خطة التعلّم" subtitle={`خطة ${child.name}`}>
      <ChildTabs className="mb-3" />
      <Panel title="مدة الجلسة اليومية" hint="جلسات قصيرة منتظمة أنفع من جلسة طويلة متعبة.">
        <div className="grid grid-cols-5 gap-2" role="radiogroup">
          {PRESETS.map((m) => (
            <button key={m} role="radio" aria-checked={!isCustom && plan.dailyMinutes === m} onClick={() => { setCustom(false); set({ dailyMinutes: m }) }} className={cn('min-h-14 rounded-2xl border-2 text-center transition', !isCustom && plan.dailyMinutes === m ? 'border-forest bg-mint' : 'border-cream-deep bg-paper')}>
              <span className="font-display block text-xl font-extrabold leading-none text-forest">{ar(m)}</span><span className="text-[0.62rem] text-ink-soft">دقيقة</span>
            </button>
          ))}
          <button role="radio" aria-checked={isCustom} onClick={() => setCustom(true)} className={cn('min-h-14 rounded-2xl border-2 text-xs font-semibold transition', isCustom ? 'border-forest bg-mint text-forest' : 'border-cream-deep bg-paper text-ink-soft')}>مدة أخرى</button>
        </div>
        {isCustom && <div className="mt-3 flex items-center justify-between"><span className="text-sm text-forest">المدة التي تناسبكم</span><Stepper value={plan.dailyMinutes} onChange={(v) => set({ dailyMinutes: v })} min={3} max={30} suffix="د" /></div>}
        {plan.dailyMinutes > 20 && <p className="mt-2 text-xs text-[#8a6410]">الجلسات الطويلة قد تُتعب الطفل. جرّبوا تقسيمها.</p>}
      </Panel>

      <Panel title="أيام التعلّم" hint={`${ar(plan.days.length)} أيام في الأسبوع. الغياب يومًا لا يمحو أي تقدم.`}>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAYS.map((d, i) => {
            const on = plan.days.includes(i)
            return (
              <button key={d} aria-pressed={on} aria-label={d} onClick={() => set({ days: on ? plan.days.filter((x) => x !== i) : [...plan.days, i].sort((a, b) => a - b) })} className={cn('grid min-h-12 place-items-center rounded-2xl text-[0.7rem] font-bold transition', on ? 'bg-forest text-cream' : 'border-2 border-dashed border-forest/20 text-ink-soft')}>
                {d.replace('ال', '').slice(0, 3)}
              </button>
            )
          })}
        </div>
      </Panel>

      <Panel title="وتيرة التعلّم" hint={PACE_NOTE[plan.pace]}>
        <Segmented value={plan.pace} onChange={(v) => set({ pace: v })} options={PACE} />
      </Panel>

      <Panel title="ماذا يحفظ؟" hint="يحدد ما يُطلب في مختبر الحفظ والتسميع.">
        <div className="grid gap-2" role="radiogroup">
          {([['main', 'نص الحديث فقط', 'ما بعد سند الراوي وقبل التخريج. مناسب للبداية وللصغار.'], ['full', 'الحديث كاملًا', 'مع اسم الراوي في أوله والتخريج في آخره، كما في كتاب الأربعين.']] as const).map(([v, t, hint]) => (
            <button key={v} role="radio" aria-checked={plan.scope === v} onClick={() => set({ scope: v })} className={cn('rounded-2xl border-2 p-3 text-start transition', plan.scope === v ? 'border-forest bg-mint' : 'border-cream-deep bg-paper')}>
              <span className="block text-sm font-bold text-forest">{t}</span><span className="block text-xs leading-relaxed text-ink-soft">{hint}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-ink-soft">يعرض التطبيق دائمًا الراوي ونص الحديث والتخريج في أقسام منفصلة، حتى لا يختلط كلام النبي ﷺ بغيره.</p>
      </Panel>

      <Panel title="متى نعدّ الحديث «مكتملًا»؟" hint="فتح الدرس أو سماع التسجيل لا يكفي وحده.">
        <div className="flex min-h-12 items-center justify-between py-2"><span className="text-sm font-semibold text-forest">إثبات الحفظ</span><span className="rounded-full bg-forest px-3 py-1 text-xs font-bold text-cream">أساسي دائمًا</span></div>
        <Toggle label="إكمال خطوات المحطة الثماني" checked={plan.requirements.journey} onChange={(v) => req('journey', v)} />
        <Toggle label="اجتياز تقييم الفهم" hint="بأسئلة التطبيق حيث يوجد درس معتمد، وبتأكيدك أنت في بقية الأحاديث" checked={plan.requirements.understanding} onChange={(v) => req('understanding', v)} />
        <Toggle label="إتمام نشاط التطبيق" checked={plan.requirements.application} onChange={(v) => req('application', v)} />
        <Toggle label="مراجعة واحدة بعد الحفظ" hint="يكتمل الحديث بعد أول مراجعة ناجحة في يوم لاحق" checked={plan.requirements.review} onChange={(v) => req('review', v)} />
        <Toggle label="اعتماد الوالدين" hint="يُنصح به للأعمار ٦–٨" checked={plan.requirements.parentVerification} onChange={(v) => req('parentVerification', v)} />
      </Panel>
      <Notice kind="verified" title="التغيير لا يسحب إنجازًا">تعديل الشروط يغيّر ما يُطلب من الآن فصاعدًا، والمكافآت المستحقة تبقى مستحقة.</Notice>
    </PScreen>
  )
}
