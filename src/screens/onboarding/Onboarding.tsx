import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Plus, Settings2, Trash2 } from 'lucide-react'
import type { Agreement, AvatarId, ChildProfile, RewardMilestone } from '@/domain/types'
import { HADITHS } from '@/content'
import { exampleMilestones, newMilestone, sortMilestones } from '@/engines/rewards'
import { useStore } from '@/store'
import { defaultPlan, emptyAgreement } from '@/store/seed'
import { R } from '@/routes'
import { AGE_BAND_LABEL, WEEKDAYS, ageBand, ar, cn } from '@/lib/util'
import { AVATARS, Avatar } from '@/art/Avatar'
import { GuideSays } from '@/art/Guide'
import { Confetti } from '@/ui/Confetti'
import { Button, Card, Field, ProgressBar, Screen, Segmented, Sheet, Stepper, TextArea, TextInput } from '@/ui/kit'
import { ImagePicker, MilestoneForm } from '@/ui/MilestoneForm'
import { AgreementDocument } from './AgreementDocument'
import { GUIDE } from '@/content/speech-static'

const BAND_NOTE = {
  '6-8': ['الاستماع أولًا وقراءة قليلة', 'رسوم كبيرة وأسئلة بسيطة', 'جلسات قصيرة', 'مشاركة أكبر من الوالدين'],
  '9-11': ['تعلّم مستقل', 'ألعاب تفاعلية وتحديات شخصية', 'حفظ منظم على مقاطع', 'شرح مصوّر'],
  '12-14': ['فهم أعمق وشرح أوسع', 'أسئلة تأمل', 'حفظ مستقل', 'تقييم أكثر تحديًا'],
} as const
const TITLES = ['رفيق الطريق', 'من البطل؟', 'أين يقف اليوم؟', 'خطة التعلّم', 'محطات الإنجاز', 'الجائزة الكبرى', 'عهد الطريق']

/** Journey A: a parent, sitting with the child, creates the profile, plan, rewards and agreement. */
export function Onboarding() {
  const nav = useNavigate()
  const parent = useStore((s) => s.parent)
  const setParent = useStore((s) => s.setParent)
  const addChild = useStore((s) => s.addChild)
  const hasChild = useStore((s) => s.children.length > 0)

  const [step, setStep] = useState(0)
  const [parentName, setParentName] = useState(parent.name)
  const [pin, setPin] = useState(parent.pin)
  const [name, setName] = useState('')
  const [age, setAge] = useState(8)
  const [avatar, setAvatar] = useState<AvatarId>('owl')
  const [reading, setReading] = useState<ChildProfile['reading']>('beginner')
  const [level, setLevel] = useState<ChildProfile['level']>('new')
  const [memorized, setMemorized] = useState<number[]>([])
  const [plan, setPlan] = useState(defaultPlan(8))
  const [customMinutes, setCustomMinutes] = useState(false)
  const [milestones, setMilestones] = useState<RewardMilestone[]>(() => exampleMilestones(''))
  const [agreement, setAgreement] = useState<Agreement>(emptyAgreement)
  const [edit, setEdit] = useState<string | null>(null)
  const [pickMemorized, setPickMemorized] = useState(false)
  const [done, setDone] = useState(false)

  const band = ageBand(age)
  const ordinary = sortMilestones(milestones).filter((m) => !m.isGrand)
  const grand = milestones.find((m) => m.isGrand)!
  const patch = (id: string, p: Partial<RewardMilestone>) => setMilestones((list) => list.map((m) => (m.id === id ? { ...m, ...p } : m)))
  const editing = milestones.find((m) => m.id === edit) ?? null
  const childDraft = useMemo(() => ({ name: name.trim() || 'بطل الطريق', avatar, plan }), [name, avatar, plan])
  const signed = !!agreement.childSignedAt && !!agreement.parentSignedAt

  const canNext = [parentName.trim().length > 0 && /^\d{4}$/.test(pin), name.trim().length > 0, true, plan.days.length > 0, ordinary.every((m) => m.rewardName.trim()), grand.rewardName.trim().length > 0, signed][step]
  const hint = ['اكتب اسمك ورمزًا من أربعة أرقام', 'اكتب اسم طفلك', '', 'اختر يومًا واحدًا على الأقل', 'اكتب اسمًا لكل مكافأة أو احذفها', 'اكتب اسم الجائزة الكبرى', 'يوقّع الطفل والوالدان معًا'][step]

  const next = () => {
    if (step === 1) setPlan((p) => ({ ...defaultPlan(age), days: p.days, pace: p.pace, scope: p.scope }))
    if (step < TITLES.length - 1) return setStep(step + 1)
    setParent({ name: parentName.trim(), pin, welcomed: true })
    addChild({ name, age, avatar, reading, level, plan, memorized, milestones, agreement })
    setDone(true)
    window.setTimeout(() => nav(R.map), 1900)
  }

  if (done) {
    return (
      <div className="relative grid h-full place-items-center bg-forest px-8 text-center text-cream">
        <Confetti kind="stars" />
        <div>
          <Avatar id={avatar} size={120} ring className="mx-auto" />
          <h1 className="mt-4 font-display text-3xl font-extrabold">بدأت رحلة {name.trim()}!</h1>
          <p className="mt-2 text-cream/80">الطريق جاهز، والمكافآت في أماكنها.</p>
        </div>
      </div>
    )
  }

  return (
    <Screen
      back={step === 0 ? (hasChild ? R.map : R.welcome) : () => setStep(step - 1)}
      title={TITLES[step]}
      subtitle={`الخطوة ${ar(step + 1)} من ${ar(TITLES.length)}`}
      header={<div className="shrink-0 px-4 pb-3"><ProgressBar value={(step + 1) / TITLES.length} tone="sun" label="تقدم الإعداد" /></div>}
      footer={
        <div>
          {!canNext && hint && <p className="mb-2 text-center text-xs font-medium text-ink-soft">{hint}</p>}
          <div className="flex gap-2">
            {step > 0 && <Button tone="cream" onClick={() => setStep(step - 1)} icon={<ChevronRight size={18} />}>السابق</Button>}
            <Button className="flex-1" size="lg" disabled={!canNext} onClick={next}>{step === TITLES.length - 1 ? 'ابدآ الرحلة' : 'التالي'}{step < TITLES.length - 1 && <ChevronLeft size={18} />}</Button>
          </div>
        </div>
      }
    >
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: -22 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 22 }} transition={{ duration: 0.2 }}>
          {step === 0 && (
            <>
              <GuideSays mood="wave">{GUIDE.parentsWelcome}</GuideSays>
              <Field label="اسمك كما يحب طفلك أن يناديك"><TextInput value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="مثال: أم خالد" /></Field>
              <Field label="رمز الوالدين (٤ أرقام)" hint="يحمي إعدادات المكافآت والاعتماد. في هذا النموذج يُحفظ على الجهاز فقط.">
                <TextInput value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" dir="ltr" className="text-center font-display text-2xl tracking-[0.6em]" aria-label="رمز الوالدين" />
              </Field>
              <Card className="bg-mint">
                <p className="font-display font-extrabold text-forest">ما الذي سنجهّزه معًا؟</p>
                <ul className="mt-1 space-y-1 text-sm text-ink">{['ملف الطفل وصورته الرمزية', 'خطة يومية قصيرة تناسب عمره', 'محطات إنجاز ومكافآت تتفقون عليها', 'جائزة كبرى عند ختام الطريق', 'عهد يوقّعه الطفل والوالدان'].map((t) => <li key={t} className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-emerald" />{t}</li>)}</ul>
              </Card>
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid place-items-center"><motion.div key={avatar} initial={{ scale: 0.7, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}><Avatar id={avatar} size={116} ring /></motion.div></div>
              <div className="mt-4"><Field label="اسم الطفل"><TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="اكتب الاسم" autoFocus /></Field></div>
              <div className="mb-4 flex items-center justify-between">
                <div><span className="block text-sm font-semibold text-forest">العمر</span><span className="text-xs text-ink-soft">تجربة {AGE_BAND_LABEL[band]}</span></div>
                <Stepper value={age} onChange={setAge} min={6} max={14} suffix="سنة" />
              </div>
              <span className="mb-1.5 block text-sm font-semibold text-forest">اختر رفيقك في الصورة</span>
              <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="الصورة الرمزية">
                {(Object.keys(AVATARS) as AvatarId[]).map((id) => (
                  <button key={id} role="radio" aria-checked={avatar === id} aria-label={AVATARS[id].name} onClick={() => setAvatar(id)} className={cn('grid place-items-center gap-1 rounded-3xl border-2 p-2 transition active:scale-95', avatar === id ? 'border-emerald bg-mint' : 'border-transparent bg-paper')}>
                    <Avatar id={id} size={58} /><span className="text-[0.7rem] font-semibold text-forest">{AVATARS[id].name}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <span className="mb-1.5 block text-sm font-semibold text-forest">قدرة {childDraft.name} على القراءة</span>
              <Segmented value={reading} onChange={setReading} options={[{ value: 'pre', label: 'لم يقرأ بعد' }, { value: 'beginner', label: 'يقرأ ببطء' }, { value: 'fluent', label: 'يقرأ بطلاقة' }]} />
              <span className="mb-1.5 mt-4 block text-sm font-semibold text-forest">مستواه الحالي في حفظ الأحاديث</span>
              <Segmented value={level} onChange={setLevel} options={[{ value: 'new', label: 'يبدأ الآن' }, { value: 'some', label: 'يحفظ القليل' }, { value: 'many', label: 'يحفظ كثيرًا' }]} />
              <Card className="mt-4">
                <p className="font-display font-extrabold text-forest">أحاديث من الأربعين يحفظها الآن</p>
                <p className="text-xs leading-relaxed text-ink-soft">تبدأ هذه الأحاديث بحالة «محفوظ» مع مراجعة أولى للتأكد، ولا تُحتسب مكتملة قبل الفهم والتطبيق.</p>
                <p className="mt-2 text-sm font-semibold text-forest">{memorized.length ? memorized.map((n) => ar(n)).join('، ') : 'لم تُحدد أحاديث'}</p>
                <Button tone="cream" size="sm" className="mt-2" onClick={() => setPickMemorized(true)}>{memorized.length ? 'تعديل الاختيار' : 'اختر الأحاديث'}</Button>
              </Card>
              <Card className="mt-3 bg-lavender-soft">
                <p className="font-display font-extrabold text-forest">تجربة {AGE_BAND_LABEL[band]}</p>
                <ul className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 text-sm text-ink">{BAND_NOTE[band].map((t) => <li key={t} className="flex items-start gap-1.5"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-lavender" />{t}</li>)}</ul>
              </Card>
            </>
          )}

          {step === 3 && (
            <>
              <span className="mb-1.5 block text-sm font-semibold text-forest">وقت التعلّم كل يوم</span>
              <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="مدة التعلّم اليومية">
                {[5, 10, 15, 20].map((m) => (
                  <button key={m} role="radio" aria-checked={!customMinutes && plan.dailyMinutes === m} onClick={() => { setCustomMinutes(false); setPlan({ ...plan, dailyMinutes: m }) }} className={cn('grid min-h-16 place-items-center rounded-2xl border-2 transition', !customMinutes && plan.dailyMinutes === m ? 'border-emerald bg-mint' : 'border-cream-deep bg-paper')}>
                    <span className="font-display text-2xl font-extrabold leading-none text-forest">{ar(m)}</span><span className="text-[0.65rem] text-ink-soft">دقائق</span>
                  </button>
                ))}
                <button role="radio" aria-checked={customMinutes} onClick={() => setCustomMinutes(true)} className={cn('grid min-h-16 place-items-center rounded-2xl border-2 text-xs font-bold text-forest transition', customMinutes ? 'border-emerald bg-mint' : 'border-cream-deep bg-paper')}>مدة أخرى</button>
              </div>
              {customMinutes && <div className="mt-2 flex justify-center"><Stepper value={plan.dailyMinutes} onChange={(v) => setPlan({ ...plan, dailyMinutes: v })} min={3} max={45} suffix="د" /></div>}
              <p className="mt-2 text-xs text-ink-soft">{band === '6-8' ? 'في هذا العمر خمس إلى عشر دقائق تكفي وتزيد.' : 'الجلسة القصيرة المنتظمة أنفع من الطويلة المتقطعة.'}</p>

              <span className="mb-1.5 mt-4 block text-sm font-semibold text-forest">الأيام المفضلة</span>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS.map((d, i) => {
                  const on = plan.days.includes(i)
                  return <button key={d} aria-pressed={on} onClick={() => setPlan({ ...plan, days: on ? plan.days.filter((x) => x !== i) : [...plan.days, i].sort() })} className={cn('min-h-11 rounded-full border-2 px-3.5 text-sm font-semibold transition', on ? 'border-forest bg-forest text-cream' : 'border-cream-deep bg-paper text-ink-soft')}>{d}</button>
                })}
              </div>

              <span className="mb-1.5 mt-4 block text-sm font-semibold text-forest">وتيرة التعلّم</span>
              <Segmented value={plan.pace} onChange={(v) => setPlan({ ...plan, pace: v })} options={[{ value: 'gentle', label: 'هادئة' }, { value: 'steady', label: 'متوازنة' }, { value: 'fast', label: 'نشيطة' }]} />

              <span className="mb-1.5 mt-4 block text-sm font-semibold text-forest">ما المطلوب حفظه؟</span>
              <Segmented value={plan.scope} onChange={(v) => setPlan({ ...plan, scope: v })} options={[{ value: 'main', label: 'نص الحديث' }, { value: 'full', label: 'مع الراوي والتخريج' }]} />
              <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{plan.scope === 'main' ? 'يحفظ الطفل نص الحديث، ويقرأ اسم الراوي والمصدر دون أن يُطلب منه تسميعهما.' : 'يحفظ الطفل الحديث كاملًا: الراوي، ثم النص، ثم التخريج.'}</p>
            </>
          )}

          {step === 4 && (
            <>
              <GuideSays mood="happy" size={76}>{GUIDE.rewardsAgree}</GuideSays>
              <ul className="space-y-2">
                {ordinary.map((m) => (
                  <li key={m.id} className="rounded-3xl bg-paper p-3 shadow-card">
                    <TextInput value={m.rewardName} onChange={(e) => patch(m.id, { rewardName: e.target.value })} placeholder="اسم المكافأة" aria-label="اسم المكافأة" />
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs font-semibold text-ink-soft">تُفتح بعد</span>
                      <Stepper value={m.requiredCount} onChange={(v) => patch(m.id, { requiredCount: Math.min(41, v) })} min={1} max={41} suffix="حديثًا" />
                      <span className="flex-1" />
                      <button onClick={() => setEdit(m.id)} aria-label="تفاصيل المكافأة" className="grid size-10 place-items-center rounded-full bg-mint text-forest active:scale-95"><Settings2 size={17} /></button>
                      <button onClick={() => setMilestones((l) => l.filter((x) => x.id !== m.id))} aria-label="حذف المكافأة" className="grid size-10 place-items-center rounded-full bg-[#fde3dc] text-coral-deep active:scale-95"><Trash2 size={17} /></button>
                    </div>
                  </li>
                ))}
              </ul>
              <Button tone="cream" block className="mt-3" icon={<Plus size={18} />} onClick={() => setMilestones((l) => [...l, newMilestone({ requiredCount: Math.min(41, (ordinary[ordinary.length - 1]?.requiredCount ?? 0) + 6), rewardName: '' })])}>أضف محطة إنجاز</Button>
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">أماكن المكافآت حرة ولا ترتبط بحدود العوالم السبعة. تُحتسب كل مكافأة من الحفظ والفهم الفعليين، لا من فتح الدروس. يمكنكم التعديل لاحقًا من «رفيق الطريق».</p>
            </>
          )}

          {step === 5 && (
            <>
              <p className="mb-3 text-sm leading-relaxed text-ink-soft">الجائزة الكبرى تنتظر عند قمة الطريق بعد إتمام اثنين وأربعين حديثًا. صورتها تظهر لطفلكم على الخريطة فتذكّره بالهدف.</p>
              <Field label="اسم الجائزة الكبرى"><TextInput value={grand.rewardName} onChange={(e) => patch(grand.id, { rewardName: e.target.value })} placeholder="مثال: دراجة جديدة، رحلة عائلية…" /></Field>
              <ImagePicker value={grand.image} onChange={(v) => patch(grand.id, { image: v })} label="صورة الجائزة" />
              <div className="mt-4"><Field label="رسالتكم التي تُفتح عند الوصول"><TextArea value={grand.message} onChange={(e) => patch(grand.id, { message: e.target.value })} placeholder="أنا فخور بمثابرتك يا بطل…" /></Field></div>
              <Button tone="cream" size="sm" icon={<Settings2 size={16} />} onClick={() => setEdit(grand.id)}>شروط الجائزة الكبرى</Button>
            </>
          )}

          {step === 6 && (
            <>
              <p className="mb-3 text-sm leading-relaxed text-ink-soft">راجعوا العهد معًا، عدّلوا ما تحبون، ثم يضغط كلٌّ منكم على ختمه.</p>
              <Card className="mb-3">
                <Field label="أهدافنا (هدف في كل سطر)"><TextArea value={agreement.goals.join('\n')} onChange={(e) => setAgreement({ ...agreement, goals: e.target.value.split('\n') })} /></Field>
                <Field label={`وعد ${childDraft.name}`}><TextInput value={agreement.childPromise} onChange={(e) => setAgreement({ ...agreement, childPromise: e.target.value })} /></Field>
                <Field label="وعد الوالدين"><TextInput value={agreement.parentPromise} onChange={(e) => setAgreement({ ...agreement, parentPromise: e.target.value })} /></Field>
                <Field label="رسالة تشجيع من القلب"><TextArea value={agreement.parentMessage} onChange={(e) => setAgreement({ ...agreement, parentMessage: e.target.value })} placeholder="اكتبوا ما تحبون أن يقرأه طفلكم كلما فتح العهد" /></Field>
              </Card>
              <AgreementDocument child={childDraft} agreement={agreement} milestones={milestones} parentName={parentName.trim() || 'الوالدان'} onSign={(who) => setAgreement((a) => ({ ...a, [who === 'child' ? 'childSignedAt' : 'parentSignedAt']: Date.now() }))} />
            </>
          )}
        </motion.div>
      </AnimatePresence>

      <Sheet open={!!editing} onClose={() => setEdit(null)} title={editing?.isGrand ? 'الجائزة الكبرى' : 'تفاصيل محطة الإنجاز'} tall>
        {editing && <><MilestoneForm value={editing} onChange={(m) => setMilestones((l) => l.map((x) => (x.id === m.id ? m : x)))} /><Button block className="my-4" onClick={() => setEdit(null)}>تم</Button></>}
      </Sheet>
      <Sheet open={pickMemorized} onClose={() => setPickMemorized(false)} title="أحاديث محفوظة من قبل" tall>
        <div className="grid grid-cols-2 gap-2">
          {HADITHS.map((h) => {
            const on = memorized.includes(h.number)
            return <button key={h.number} aria-pressed={on} onClick={() => setMemorized(on ? memorized.filter((x) => x !== h.number) : [...memorized, h.number].sort((a, b) => a - b))} className={cn('flex min-h-12 items-center gap-2 rounded-2xl border-2 px-3 text-start text-sm transition', on ? 'border-emerald bg-mint font-semibold text-forest' : 'border-cream-deep bg-paper text-ink-soft')}><span className="font-display font-extrabold">{ar(h.number)}</span><span className="truncate">{h.title}</span></button>
          })}
        </div>
        <Button block className="my-4" onClick={() => setPickMemorized(false)}>تم</Button>
      </Sheet>
    </Screen>
  )
}
