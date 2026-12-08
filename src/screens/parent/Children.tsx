import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Check, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import type { AvatarId, ChildProfile } from '@/domain/types'
import { TOTAL } from '@/content'
import { counts } from '@/engines/progress'
import { exampleMilestones } from '@/engines/rewards'
import { useNow, useStore } from '@/store'
import { AVATARS, Avatar } from '@/art/Avatar'
import { Button, Empty, Field, Notice, ProgressBar, Segmented, Sheet, Stepper, TextInput } from '@/ui/kit'
import { R } from '@/routes'
import { AGE_BAND_LABEL, ageBand, ar, cn } from '@/lib/util'
import { PScreen, Panel, years } from './common'

const READING: { value: ChildProfile['reading']; label: string }[] = [{ value: 'pre', label: 'لا يقرأ بعد' }, { value: 'beginner', label: 'يقرأ ببطء' }, { value: 'fluent', label: 'يقرأ بطلاقة' }]
const LEVEL: { value: ChildProfile['level']; label: string }[] = [{ value: 'new', label: 'يبدأ من جديد' }, { value: 'some', label: 'يحفظ بعضها' }, { value: 'many', label: 'يحفظ كثيرًا منها' }]
const AGE_NOTE = { '6-8': 'تجربة تعتمد على السمع والصور، بجلسات قصيرة ومشاركة أكبر من الوالدين.', '9-11': 'تعلّم مستقل بألعاب وحفظ منظم وشرح مصوّر.', '12-14': 'فهم أعمق وأسئلة تأملية وتقييم أكثر تحديًا.' } as const

/** Every child has an independent profile, journey, agreement and review schedule. */
export function Children() {
  const nav = useNavigate()
  const children = useStore((s) => s.children)
  const active = useStore((s) => s.activeChildId)
  const progress = useStore((s) => s.progress)
  const setActive = useStore((s) => s.setActiveChild)
  const now = useNow()
  return (
    <PScreen title="الأبناء" subtitle="رحلة مستقلة لكل طفل" right={<button onClick={() => nav(R.p.child('new'))} aria-label="إضافة طفل" className="grid size-11 place-items-center rounded-full bg-sun text-forest"><Plus size={22} /></button>}>
      {children.length === 0 && <Empty title="لا يوجد ملف طفل بعد" art={<Avatar id="fox" size={84} />}>أضف طفلك الأول لتبدأ الرحلة.</Empty>}
      <ul className="space-y-3">
        {children.map((c) => {
          const k = counts(progress[c.id], c.plan, now)
          const on = c.id === active
          return (
            <li key={c.id} className={cn('rounded-3xl bg-paper p-4 shadow-card', on && 'ring-2 ring-forest')}>
              <div className="flex items-center gap-3">
                <Avatar id={c.avatar} size={60} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-extrabold leading-tight text-forest">{c.name}</p>
                  <p className="text-xs text-ink-soft">{years(c.age)} · {READING.find((r) => r.value === c.reading)?.label}</p>
                </div>
                <button onClick={() => nav(R.p.child(c.id))} aria-label={`تعديل ملف ${c.name}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-mint text-forest"><Pencil size={18} /></button>
              </div>
              <ProgressBar value={k.complete / TOTAL} className="mt-3 h-2" label={`تقدم ${c.name}`} />
              <p className="mt-1 text-[0.72rem] text-ink-soft">أكمل {ar(k.complete)} من {ar(TOTAL)} · يحفظ {ar(k.memorized)}</p>
              <div className="mt-3">
                {on ? <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-forest px-4 text-sm font-semibold text-cream"><Check size={16} />الملف المعروض الآن</span> : <Button size="sm" tone="cream" onClick={() => setActive(c.id)}>اعرض رحلة {c.name}</Button>}
              </div>
            </li>
          )
        })}
      </ul>
      <div className="mt-4 grid gap-2">
        <Button tone="forest" icon={<Sparkles size={18} />} onClick={() => nav(R.onboarding)}>إعداد كامل مع الطفل</Button>
        <Button tone="cream" icon={<Plus size={18} />} onClick={() => nav(R.p.child('new'))}>إضافة سريعة</Button>
      </div>
      <p className="mt-4 px-1 text-xs leading-relaxed text-ink-soft">الإعداد الكامل يمرّ بكما على الخطة والمحطات والجائزة الكبرى وعهد الطريق. كل طفل يتقدم بحسب قدرته، ولا يعرض التطبيق مقارنات بين الإخوة.</p>
    </PScreen>
  )
}

export function ChildEditor() {
  const nav = useNavigate()
  const { id } = useParams()
  const isNew = id === 'new'
  const existing = useStore((s) => s.children.find((c) => c.id === id))
  const add = useStore((s) => s.addChild)
  const update = useStore((s) => s.updateChild)
  const remove = useStore((s) => s.removeChild)
  const [name, setName] = useState(existing?.name ?? '')
  const [age, setAge] = useState(existing?.age ?? 8)
  const [avatar, setAvatar] = useState<AvatarId>(existing?.avatar ?? 'owl')
  const [reading, setReading] = useState<ChildProfile['reading']>(existing?.reading ?? 'beginner')
  const [level, setLevel] = useState<ChildProfile['level']>(existing?.level ?? 'new')
  const [confirm, setConfirm] = useState(false)
  if (!isNew && !existing) return <Navigate to={R.p.children} replace />

  const save = () => {
    if (isNew) add({ name, age, avatar, reading, level, milestones: exampleMilestones() })
    else update(id as string, { name: name.trim() || existing!.name, age, avatar, reading, level })
    nav(R.p.children)
  }

  return (
    <PScreen title={isNew ? 'طفل جديد' : `ملف ${existing!.name}`} back={R.p.children} footer={<Button block size="lg" tone="forest" disabled={!name.trim()} onClick={save}>{isNew ? 'أنشئ الملف' : 'احفظ التعديلات'}</Button>}>
      <div className="mb-4 grid place-items-center"><Avatar id={avatar} size={96} ring /></div>
      <Panel title="الرفيق الذي يمثّله">
        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="اختيار الصورة الرمزية">
          {(Object.keys(AVATARS) as AvatarId[]).map((a) => (
            <button key={a} role="radio" aria-checked={a === avatar} onClick={() => setAvatar(a)} className={cn('grid place-items-center gap-1 rounded-2xl p-2 transition', a === avatar ? 'bg-mint ring-2 ring-forest' : 'bg-cream/60')}>
              <Avatar id={a} size={48} />
              <span className="text-[0.65rem] font-medium text-ink-soft">{AVATARS[a].name}</span>
            </button>
          ))}
        </div>
      </Panel>
      <Panel>
        <Field label="اسم الطفل"><TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="الاسم الذي يحب أن يُنادى به" maxLength={20} /></Field>
        <div className="mb-3 flex items-center justify-between gap-3">
          <div><span className="block text-sm font-semibold text-forest">العمر</span><span className="text-xs text-ink-soft">{AGE_BAND_LABEL[ageBand(age)]}</span></div>
          <Stepper value={age} onChange={setAge} min={5} max={15} />
        </div>
        <p className="mb-3 rounded-2xl bg-mint/50 p-3 text-xs leading-relaxed text-forest">{AGE_NOTE[ageBand(age)]}</p>
        <span className="mb-1.5 block text-sm font-semibold text-forest">القراءة</span>
        <Segmented value={reading} onChange={setReading} options={READING} className="mb-3" />
        <span className="mb-1.5 block text-sm font-semibold text-forest">مستواه في حفظ الأربعين</span>
        <Segmented value={level} onChange={setLevel} options={LEVEL} />
      </Panel>
      {isNew && <Notice kind="demo" title="تُضاف محطات مكافآت مقترحة">يمكنك تعديلها أو حذفها من «المكافآت والمحطات»، أو استخدم «الإعداد الكامل» لتصميمها مع طفلك.</Notice>}
      {!isNew && <Button tone="ghost" className="mt-2 text-coral-deep" icon={<Trash2 size={18} />} onClick={() => setConfirm(true)}>احذف هذا الملف</Button>}
      <Sheet open={confirm} onClose={() => setConfirm(false)} title={`حذف ملف ${existing?.name ?? ''}؟`}>
        <p className="mb-4 text-sm leading-relaxed text-ink-soft">سيُحذف من هذا الجهاز تقدمه ومحطاته وعهده وتسجيلاته الصوتية. لا يمكن التراجع عن هذا.</p>
        <div className="flex gap-2 pb-2"><Button tone="cream" className="flex-1" onClick={() => setConfirm(false)}>تراجع</Button><Button tone="coral" className="flex-1" onClick={() => { remove(id as string); nav(R.p.children) }}>احذف الملف</Button></div>
      </Sheet>
    </PScreen>
  )
}
