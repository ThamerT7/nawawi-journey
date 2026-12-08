import { useRef, useState } from 'react'
import { Camera, ImagePlus, Trash2 } from 'lucide-react'
import type { RewardMilestone } from '@/domain/types'
import { HADITHS } from '@/content'
import { fileToDataUrl } from '@/lib/image'
import { ar, cn, hadithCount } from '@/lib/util'
import { Button, Chip, Field, Segmented, Sheet, Stepper, TextArea, TextInput, Toggle } from './kit'
import { Chest } from '@/art/Chest'

/** Picture of a reward: the family's own photo, or a friendly placeholder until one is added. */
export function RewardImage({ m, className, rounded = 'rounded-3xl' }: { m: Pick<RewardMilestone, 'image' | 'rewardName' | 'isGrand'>; className?: string; rounded?: string }) {
  return m.image ? (
    <img src={m.image} alt={m.rewardName || 'صورة الجائزة'} className={cn('aspect-[4/3] w-full object-cover', rounded, className)} />
  ) : (
    <div className={cn('grid aspect-[4/3] w-full place-items-center bg-gradient-to-b from-sky-soft to-cream', rounded, className)}>
      <Chest state="near" size={96} grand={m.isGrand} />
    </div>
  )
}

export function ImagePicker({ value, onChange, label = 'صورة الجائزة' }: { value: string | null; onChange: (v: string | null) => void; label?: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const pick = async (f?: File) => {
    if (!f) return
    try { onChange(await fileToDataUrl(f)); setError('') } catch { setError('تعذرت قراءة الصورة. جرّب صورة أخرى.') }
  }
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-forest">{label}</span>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      {value ? (
        <div className="relative">
          <img src={value} alt="" className="aspect-[4/3] w-full rounded-3xl object-cover" />
          <div className="absolute bottom-3 left-3 flex gap-2">
            <button type="button" onClick={() => input.current?.click()} className="grid size-11 place-items-center rounded-full bg-paper text-forest shadow-soft" aria-label="تغيير الصورة"><Camera size={18} /></button>
            <button type="button" onClick={() => onChange(null)} className="grid size-11 place-items-center rounded-full bg-paper text-coral-deep shadow-soft" aria-label="حذف الصورة"><Trash2 size={18} /></button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={() => input.current?.click()} className="grid aspect-[4/3] w-full place-items-center rounded-3xl border-2 border-dashed border-emerald/50 bg-mint/50 text-emerald-deep transition active:scale-[0.99]">
          <span className="grid place-items-center gap-2"><ImagePlus size={34} /><span className="font-display font-bold">أضف صورة من جهازك</span><span className="text-xs text-ink-soft">تبقى الصورة على هذا الجهاز فقط</span></span>
        </button>
      )}
      {error && <p className="mt-1 text-xs text-coral-deep">{error}</p>}
    </div>
  )
}

/** Editor for one reward milestone. Used by onboarding and by the parent reward editor. */
export function MilestoneForm({ value, onChange, compact }: { value: RewardMilestone; onChange: (m: RewardMilestone) => void; compact?: boolean }) {
  const [pick, setPick] = useState(false)
  const set = <K extends keyof RewardMilestone>(k: K, v: RewardMilestone[K]) => onChange({ ...value, [k]: v })
  const req = (k: keyof RewardMilestone['requires'], v: boolean) => onChange({ ...value, requires: { ...value.requires, [k]: v } })
  return (
    <div>
      <Field label={value.isGrand ? 'اسم الجائزة الكبرى' : 'اسم المكافأة'}>
        <TextInput value={value.rewardName} onChange={(e) => set('rewardName', e.target.value)} placeholder={value.isGrand ? 'مثال: دراجة جديدة' : 'مثال: وجبة من اختياري'} />
      </Field>
      {!compact && (
        <Field label="عنوان المحطة"><TextInput value={value.title} onChange={(e) => set('title', e.target.value)} placeholder="مثال: أول ستة أحاديث" /></Field>
      )}
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <span className="block text-sm font-semibold text-forest">عدد الأحاديث المطلوبة</span>
          <span className="text-xs text-ink-soft">{value.isGrand ? 'الجائزة الكبرى عند ختام الطريق' : `تُفتح بعد ${hadithCount(value.requiredCount)}`}</span>
        </div>
        <Stepper value={value.requiredCount} onChange={(v) => set('requiredCount', v)} min={1} max={42} />
      </div>
      {!compact && (
        <>
          <Field label="وصف المكافأة"><TextInput value={value.rewardDescription} onChange={(e) => set('rewardDescription', e.target.value)} placeholder="تفاصيل تتفقان عليها" /></Field>
          <ImagePicker value={value.image} onChange={(v) => set('image', v)} />
          <div className="mt-4 rounded-3xl bg-paper p-4 shadow-card">
            <p className="mb-1 font-display font-bold text-forest">متى يُحتسب الحديث؟</p>
            <p className="mb-1 text-xs text-ink-soft">تُحسب الأهلية من التعلّم الفعلي، لا من فتح الدروس.</p>
            <Toggle label="أن يُحفظ الحديث" checked={value.requires.memorized} onChange={(v) => req('memorized', v)} />
            <Toggle label="أن يُفهم معناه" checked={value.requires.understood} onChange={(v) => req('understood', v)} />
            <Toggle label="أن يُراجع مرة على الأقل" checked={value.requires.reviewed} onChange={(v) => req('reviewed', v)} />
            <Toggle label="أن يعتمده أحد الوالدين" checked={value.requires.parentVerified} onChange={(v) => req('parentVerified', v)} />
            <div className="mt-2 border-t border-cream-deep pt-2">
              <Toggle label="تحتاج المكافأة إلى اعتمادي قبل فتحها" hint="عند إيقافه تُفتح المكافأة تلقائيًا فور تحقق الشروط" checked={value.needsApproval} onChange={(v) => set('needsApproval', v)} />
            </div>
          </div>
          <div className="mt-4">
            <span className="mb-1.5 block text-sm font-semibold text-forest">أحاديث محددة مطلوبة (اختياري)</span>
            <div className="flex flex-wrap gap-1.5">
              {value.specificHadiths.map((n) => <Chip key={n}>الحديث {ar(n)}</Chip>)}
              <Button size="sm" tone="cream" flat onClick={() => setPick(true)}>{value.specificHadiths.length ? 'تعديل' : 'اختر أحاديث'}</Button>
            </div>
          </div>
          <div className="mt-4"><Field label="رسالة تشجيع تظهر عند فتح المكافأة"><TextArea value={value.message} onChange={(e) => set('message', e.target.value)} placeholder="أنا فخور بمثابرتك يا بطل…" /></Field></div>
          <span className="mb-1.5 block text-sm font-semibold text-forest">طريقة الاحتفال</span>
          <Segmented value={value.celebration} onChange={(v) => set('celebration', v)} options={[{ value: 'confetti', label: 'قصاصات ملونة' }, { value: 'stars', label: 'نجوم' }, { value: 'calm', label: 'هادئ' }]} />
        </>
      )}
      <Sheet open={pick} onClose={() => setPick(false)} title="أحاديث لا بد منها في هذه المحطة" tall>
        <div className="grid grid-cols-2 gap-2 pb-4">
          {HADITHS.map((h) => {
            const on = value.specificHadiths.includes(h.number)
            return (
              <button key={h.number} type="button" aria-pressed={on} onClick={() => set('specificHadiths', on ? value.specificHadiths.filter((x) => x !== h.number) : [...value.specificHadiths, h.number].sort((a, b) => a - b))} className={cn('flex min-h-12 items-center gap-2 rounded-2xl border-2 px-3 text-start text-sm transition', on ? 'border-emerald bg-mint font-semibold text-forest' : 'border-cream-deep bg-paper text-ink-soft')}>
                <span className="font-display font-extrabold">{ar(h.number)}</span><span className="truncate">{h.title}</span>
              </button>
            )
          })}
        </div>
      </Sheet>
    </div>
  )
}
