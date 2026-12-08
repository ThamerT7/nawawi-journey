import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarPlus, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react'
import type { RecordingMeta, Settings } from '@/domain/types'
import { CONTENT_META, hadith } from '@/content'
import { useStore } from '@/store'
import { SPEECH_VOICE, useSpeechSupport } from '@/lib/speech'
import { RecordingPlayer } from '@/ui/recording'
import { Button, Field, Notice, Segmented, Sheet, Tag, TextInput, Toggle } from '@/ui/kit'
import { R } from '@/routes'
import { ar, fmtDate } from '@/lib/util'
import { NavRow, PScreen, Panel } from './common'

const KIND: Record<RecordingMeta['kind'], string> = { recitation: 'تسميع', encouragement: 'رسالة تشجيع', feedback: 'ملاحظة صوتية للطفل' }
const RETENTION: { value: Settings['retention']; label: string }[] = [{ value: 'keep', label: 'أحتفظ بها' }, { value: 'delete-after-approval', label: 'تُحذف بعد الاعتماد' }, { value: '30-days', label: 'تُحذف بعد ٣٠ يومًا' }]

/** Privacy, accessibility, parental code and the demonstration tools. */
export function SettingsScreen() {
  const nav = useNavigate()
  const settings = useStore((s) => s.settings)
  const speech = useSpeechSupport()
  const update = useStore((s) => s.updateSettings)
  const recordings = useStore((s) => s.recordings)
  const children = useStore((s) => s.children)
  const parent = useStore((s) => s.parent)
  const setParent = useStore((s) => s.setParent)
  const deleteRecording = useStore((s) => s.deleteRecording)
  const deleteAll = useStore((s) => s.deleteAllRecordings)
  const advance = useStore((s) => s.advanceDemoDays)
  const reset = useStore((s) => s.resetDemo)
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')
  const [pinSaved, setPinSaved] = useState(false)
  const [confirm, setConfirm] = useState<null | 'recordings' | 'reset'>(null)
  const pinOk = /^\d{4}$/.test(pin) && pin === pin2
  const sorted = [...recordings].sort((a, b) => b.at - a.at)

  return (
    <PScreen title="الخصوصية والإعدادات" subtitle="كل شيء محفوظ على هذا الجهاز فقط">
      <Panel title="خصوصية الطفل" action={<ShieldCheck size={20} className="text-emerald" aria-hidden />}>
        <Toggle label="أوافق على تسجيل صوت طفلي" hint="للتسميع فقط، ولا يغادر التسجيل هذا الجهاز. عند الإيقاف يسمّع الطفل أمامكم مباشرة." checked={settings.recordingConsent} onChange={(v) => update({ recordingConsent: v })} />
        <span className="mb-1.5 mt-3 block text-sm font-semibold text-forest">مدة الاحتفاظ بالتسجيلات</span>
        <Segmented value={settings.retention} onChange={(v) => update({ retention: v })} options={RETENTION} />
        <ul className="mt-3 space-y-1 text-xs leading-relaxed text-ink-soft">
          <li>• لا محادثات عامة، ولا ملفات علنية، ولا لوحات ترتيب، ولا إعلانات.</li>
          <li>• لا يُشارَك أي تسجيل، ولا يُستخدم صوت الطفل لتدريب أي نموذج.</li>
          <li>• لا نجمع إلا الاسم الأول والعمر وما يلزم للتعلّم.</li>
        </ul>
      </Panel>

      <Panel title="التسجيلات المحفوظة" hint={sorted.length ? `${ar(sorted.length)} على هذا الجهاز` : 'لا توجد تسجيلات محفوظة.'} action={sorted.length ? <Button size="sm" tone="ghost" className="text-coral-deep" icon={<Trash2 size={15} />} onClick={() => setConfirm('recordings')}>حذف الكل</Button> : undefined}>
        <ul className="space-y-3">
          {sorted.map((r) => (
            <li key={r.id}>
              <p className="mb-1 text-xs text-ink-soft">{KIND[r.kind]}{r.hadith ? ` · ${hadith(r.hadith).title}` : ''} · {children.find((c) => c.id === r.childId)?.name ?? '—'} · {fmtDate(r.at)}</p>
              <RecordingPlayer id={r.id} onDelete={() => deleteRecording(r.id)} />
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="سهولة الاستخدام">
        <span className="mb-1.5 block text-sm font-semibold text-forest">حجم الخط</span>
        <Segmented value={settings.textScale} onChange={(v) => update({ textScale: v })} options={[{ value: 1, label: 'عادي' }, { value: 1.15, label: 'كبير' }, { value: 1.3, label: 'أكبر' }]} />
        <p className="hadith mt-2 rounded-2xl bg-mint/40 p-3 text-xl text-forest">{hadith(16).segments.find((s) => s.kind === 'matn')?.text}</p>
        <div className="mt-2">
          <Toggle label="تقليل الحركة" hint="يوقف القصاصات الملونة والحركات المتكررة" checked={settings.reduceMotion} onChange={(v) => update({ reduceMotion: v })} />
          <Toggle label="زر «اقرأ لي»" hint="يُسمع الطفل الأسئلة والاختيارات والشرح والقصص من تسجيلات جاهزة، حتى لا تكون القراءة عائقًا." checked={settings.readAloud !== false} onChange={(v) => update({ readAloud: v })} />
          {settings.readAloud !== false && SPEECH_VOICE && <p className="mb-1 text-xs leading-relaxed text-ink-soft">التسجيلات بصوت اصطناعي ({SPEECH_VOICE.provider}) من نص مشكول، ولم يراجع نطقها مختص بعد.</p>}
          {settings.readAloud !== false && <Toggle label="صوت الجهاز لما لا تسجيل له" hint="يقرأ كلام المرشد «نبيه» وما لم يُسجَّل بعد بصوت الجهاز الآلي. نص الحديث لا يُقرأ بهذا الصوت أبدًا." checked={settings.deviceVoice === true} onChange={(v) => update({ deviceVoice: v })} />}
        </div>
        {settings.readAloud !== false && settings.deviceVoice === true && <p className="mt-1 text-xs leading-relaxed text-ink-soft">{speech === 'ready' ? 'الصوت من جهازكم، وتختلف جودته من جهاز لآخر، وقد يخطئ في نطق بعض الكلمات غير المشكولة.' : speech === 'no-arabic' ? 'هذا الجهاز لا يحوي صوتًا عربيًا، فلن يظهر الزر. يمكن إضافة صوت عربي من إعدادات الجهاز.' : 'هذا المتصفح لا يدعم القراءة الصوتية، فلن يظهر الزر.'}</p>}
      </Panel>

      <Panel title="حساب الوالدين">
        <Field label="الاسم الذي يظهر في اللوحة"><TextInput value={parent.name} onChange={(e) => setParent({ name: e.target.value })} maxLength={24} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="رمز جديد (٤ أرقام)"><TextInput value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '').slice(0, 4)); setPinSaved(false) }} inputMode="numeric" type="password" autoComplete="off" dir="ltr" /></Field>
          <Field label="أعد كتابته"><TextInput value={pin2} onChange={(e) => { setPin2(e.target.value.replace(/\D/g, '').slice(0, 4)); setPinSaved(false) }} inputMode="numeric" type="password" autoComplete="off" dir="ltr" /></Field>
        </div>
        {pin.length === 4 && pin2.length === 4 && pin !== pin2 && <p className="mb-2 text-xs text-coral-deep">الرمزان غير متطابقين.</p>}
        <Button size="sm" tone="forest" disabled={!pinOk} onClick={() => { setParent({ pin }); setPin(''); setPin2(''); setPinSaved(true) }}>غيّر الرمز</Button>
        {pinSaved && <p className="mt-2 text-xs font-semibold text-emerald-deep">تم تغيير الرمز.</p>}
        <Notice kind="sim" title="حماية محلية" className="mt-3">الرمز محفوظ على الجهاز دون تشفير، وهو كافٍ للعرض فقط. الإصدار النهائي يحتاج إلى توثيق حقيقي.</Notice>
      </Panel>

      <Panel title="أدوات العرض التجريبي" action={<Tag kind="sim">للتجربة فقط</Tag>} hint="لاستكشاف المراجعة المتباعدة دون انتظار أيام حقيقية.">
        <p className="mb-2 text-sm text-forest">{settings.demoDayOffset ? `ساعة التطبيق متقدمة ${ar(settings.demoDayOffset)} ${settings.demoDayOffset <= 10 ? 'أيام' : 'يومًا'} عن اليوم الحقيقي.` : 'ساعة التطبيق تطابق اليوم الحقيقي.'}</p>
        <div className="flex flex-wrap gap-2">
          {[1, 3, 7].map((d) => <Button key={d} size="sm" tone="lavender" icon={<CalendarPlus size={15} />} onClick={() => advance(d)}>{d === 1 ? 'قدّم يومًا' : `قدّم ${ar(d)} أيام`}</Button>)}
          {settings.demoDayOffset !== 0 && <Button size="sm" tone="cream" onClick={() => update({ demoDayOffset: 0 })}>أعد الساعة</Button>}
        </div>
        <Button size="sm" tone="ghost" className="mt-3 text-coral-deep" icon={<RotateCcw size={15} />} onClick={() => setConfirm('reset')}>أعد النموذج إلى بدايته</Button>
      </Panel>

      <Panel title="مصادر نصوص الأحاديث">
        <p className="text-sm leading-relaxed text-forest">{CONTENT_META.edition}</p>
        <ul className="mt-2 space-y-1.5">{CONTENT_META.sources.map((s) => <li key={s.id} className="rounded-2xl bg-mint/40 p-2.5 text-xs text-forest"><b>{s.role}</b><span className="block break-all text-ink-soft" dir="ltr">{s.id}</span></li>)}</ul>
        <p className="mb-1 mt-3 text-xs font-semibold text-ink-soft">تعديلات طباعية فقط، دون مساس بالألفاظ:</p>
        <ul className="space-y-0.5 text-xs leading-relaxed text-ink-soft">{CONTENT_META.normalizations.map((x) => <li key={x}>• {x}</li>)}</ul>
        <div className="-mx-2 mt-2">
          <NavRow icon={<ShieldCheck size={18} />} title="حالة المحتوى العلمي" to={R.p.content} />
          <NavRow icon={<ShieldCheck size={18} />} title="مراجعة نطق التسجيلات" hint="استمع لكل حديث وعلّم على ما يحتاج إعادة" to={R.p.audioReview} />
        </div>
      </Panel>

      <Sheet open={confirm !== null} onClose={() => setConfirm(null)} title={confirm === 'reset' ? 'إعادة النموذج إلى بدايته؟' : 'حذف كل التسجيلات؟'}>
        <p className="mb-4 text-sm leading-relaxed text-ink-soft">{confirm === 'reset' ? 'سيُمحى كل ما أضفته من أطفال وتقدم ومكافآت وتسجيلات، وتعود بيانات العرض الأولى. ستُطلب منك إعادة إدخال الرمز ١٢٣٤.' : 'ستُحذف جميع التسجيلات الصوتية من هذا الجهاز نهائيًا. تبقى نتائج التقييم كما هي.'}</p>
        <div className="flex gap-2 pb-2">
          <Button tone="cream" className="flex-1" onClick={() => setConfirm(null)}>تراجع</Button>
          <Button tone="coral" className="flex-1" onClick={() => { if (confirm === 'reset') { reset(); nav(R.root) } else deleteAll(); setConfirm(null) }}>{confirm === 'reset' ? 'أعد النموذج' : 'احذف الكل'}</Button>
        </div>
      </Sheet>
    </PScreen>
  )
}
