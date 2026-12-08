import { useRef, useState } from 'react'
import { CheckCircle2, CircleDashed, FileUp, ShieldCheck, XCircle } from 'lucide-react'
import generated from '@/content/generated/hadiths.json'
import { CONTENT_META, HADITHS, audioTrack } from '@/content'
import { DEMO_CONTENT } from '@/content/demo'
import { Button, Notice, Segmented, Tag, TextArea } from '@/ui/kit'
import { ar, cn } from '@/lib/util'
import { PScreen, Panel } from './common'
import { validateImport, type ValidationResult } from './validate'

type Tab = 'library' | 'workflow' | 'models' | 'import'
const STAGES = [
  { title: 'مسودة', who: 'محرر المحتوى', note: 'إنشاء الدرس أو رفع النص أو التسجيل.' },
  { title: 'مطابقة النص', who: 'أداة آلية ثم مدقق', note: 'مطابقة ألفاظ الحديث كلمةً كلمة على المصدر المعتمد.' },
  { title: 'مراجعة تربوية', who: 'مختص في تعليم الأطفال', note: 'ملاءمة الشرح والقصة والأسئلة لكل فئة عمرية.' },
  { title: 'مراجعة علمية', who: 'مختص في الحديث الشريف', note: 'صحة المعاني والتخريج والأحكام والتصنيف الموضوعي.' },
  { title: 'اعتماد ونشر', who: 'مشرف المحتوى', note: 'إصدار مرقّم يمكن الرجوع عنه.' },
]
const MODELS: [string, string][] = [
  ['Hadith', 'id · number · parts[kind, text] · title · narrator · books · themes · difficulty · minutes · edition · verification · version'],
  ['HadithSegment', 'part · kind · text · words · secondary · audio timestamps · difficulty'],
  ['EducationalContent', 'hadith · status · discover · vocabulary · explanation[6-8 | 9-11 | 12-14] · values · objectives · story · quiz · scenarios · challenge · discussion · pairs'],
  ['AudioTrack', 'id · type · hadith · segment · url · reader · durationMs · timestamps · language · verification · license'],
  ['HadithProgress', 'steps · segLevel · segLapses · memorization · understanding · application · retention · attempts · parent'],
  ['RewardMilestone', 'id · requiredCount · specificHadiths · requires · needsApproval · rewardName · image · message · earnedAt · approvedAt · deliveredAt'],
]

/** Read-only preview of the scholarly content pipeline, with a working import validator. */
export function ContentScreen() {
  const [tab, setTab] = useState<Tab>('library')
  const [text, setText] = useState('')
  const [out, setOut] = useState<{ error?: string; results: ValidationResult[] } | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const matched = HADITHS.filter((h) => h.verification.wordsMatchSource && h.verification.crossCheckedSecondSource).length
  const reviewed = HADITHS.filter((h) => h.verification.scholarReviewed).length
  const lessons = HADITHS.filter((h) => h.education).length
  const audio = HADITHS.filter((h) => audioTrack(h.number, 'hadith').verification === 'verified').length
  const records = (generated as unknown as { hadiths: unknown[] }).hadiths
  const loadSample = (kind: 'hadith' | 'education' | 'broken') => {
    const hadithSample = structuredClone(records[15]) as { segments: { text: string }[] }
    if (kind === 'broken') hadithSample.segments[0].text = hadithSample.segments[0].text.split(' ').slice(1).join(' ')
    setText(JSON.stringify(kind === 'education' ? DEMO_CONTENT[16] : hadithSample, null, 1)); setOut(null)
  }
  const valid = out?.results.filter((r) => r.issues.length === 0) ?? []

  return (
    <PScreen title="المحتوى العلمي" subtitle="معاينة لإدارة المحتوى ومراجعته">
      <Notice kind="offline" title="نظام إدارة المحتوى غير متصل" className="mb-3">هذه معاينة للقراءة توضّح كيف سيعمل المحررون والمراجعون. لا يُعدَّل هنا أي محتوى.</Notice>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'library', label: 'المحتوى' }, { value: 'workflow', label: 'الاعتماد' }, { value: 'models', label: 'النماذج' }, { value: 'import', label: 'الاستيراد' }]} className="mb-3" />

      {tab === 'library' && (
        <>
          <div className="mb-3 grid grid-cols-2 gap-2">
            {[[matched, 'نصوص مطابقة لمصدرين رقميين'], [reviewed, 'نصوص راجعها مختص'], [lessons, 'دروس تجريبية كاملة'], [audio, 'تسجيلات صوتية معتمدة']].map(([v, l]) => (
              <div key={l as string} className="rounded-2xl bg-paper p-3 shadow-card"><div className="font-display text-2xl font-extrabold leading-none text-forest">{ar(v as number)}<span className="text-sm font-medium text-ink-soft"> / {ar(HADITHS.length)}</span></div><div className="mt-1 text-[0.72rem] leading-tight text-ink-soft">{l}</div></div>
            ))}
          </div>
          <p className="mb-2 px-1 text-xs leading-relaxed text-ink-soft">{CONTENT_META.edition}</p>
          <div className="overflow-hidden rounded-3xl bg-paper shadow-card">
            {HADITHS.map((h, i) => (
              <div key={h.number} className={cn('px-3 py-2.5', i % 2 === 1 && 'bg-cream/50')}>
                <p className="text-sm font-bold text-forest"><span className="font-display">{ar(h.number)}</span> · {h.title}</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {h.verification.wordsMatchSource && h.verification.crossCheckedSecondSource ? <Tag kind="verified">النص مطابق</Tag> : <Tag kind="offline">النص لم يُطابق</Tag>}
                  {h.verification.scholarReviewed ? <Tag kind="verified">مراجَع علميًا</Tag> : <Tag kind="placeholder">بانتظار المراجعة العلمية</Tag>}
                  {h.educationStatus === 'demo-pending-review' ? <Tag kind="demo">درس تجريبي</Tag> : h.educationStatus === 'verified-source' ? <Tag kind="verified">درس معتمد</Tag> : <Tag kind="placeholder">الدرس قيد الإعداد</Tag>}
                  <Tag kind="offline">لا تسجيل صوتي</Tag>
                  {h.parentGuidance && <Tag kind="demo">يحتاج مرافقة</Tag>}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'workflow' && (
        <>
          <Panel title="مراحل اعتماد أي محتوى ديني" hint="لا يُنشر شيء للأطفال قبل المرحلة الخامسة.">
            <ol className="space-y-3">
              {STAGES.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="font-display grid size-8 shrink-0 place-items-center rounded-full bg-forest text-sm font-extrabold text-sun">{ar(i + 1)}</span>
                  <div><p className="text-sm font-bold text-forest">{s.title} <span className="font-normal text-ink-soft">· {s.who}</span></p><p className="text-xs leading-relaxed text-ink-soft">{s.note}</p></div>
                </li>
              ))}
            </ol>
          </Panel>
          <Panel title="أين يقف محتوى هذا النموذج؟">
            <ul className="space-y-2 text-sm leading-relaxed text-forest">
              <li className="flex gap-2"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald" aria-hidden />نصوص الأحاديث الـ{ar(matched)}: اجتازت المطابقة الآلية (المرحلة ٢) وتنتظر مدققًا على طبعة ورقية محققة.</li>
              <li className="flex gap-2"><CircleDashed size={18} className="mt-0.5 shrink-0 text-sun-deep" aria-hidden />الدروس التجريبية ({ar(lessons)}): مسودات (المرحلة ١) تنتظر المراجعة التربوية والعلمية.</li>
              <li className="flex gap-2"><CircleDashed size={18} className="mt-0.5 shrink-0 text-ink-soft/50" aria-hidden />بقية الدروس والتصنيف الموضوعي والتسجيلات: لم تبدأ.</li>
            </ul>
          </Panel>
          <Panel title="ما سيتيحه النظام للمحررين">
            <ul className="grid grid-cols-2 gap-1.5 text-xs text-forest">
              {['إنشاء المحتوى', 'رفع التسجيلات', 'رفع الصور', 'توثيق نص الحديث', 'إدارة الدروس', 'إدارة القصص', 'إدارة التقييمات', 'سير الاعتماد العلمي', 'إصدارات مرقّمة'].map((x) => <li key={x} className="rounded-xl bg-mint/50 px-2.5 py-2">{x}</li>)}
            </ul>
          </Panel>
        </>
      )}

      {tab === 'models' && (
        <Panel title="نماذج البيانات" hint="المعرّفة في src/domain/types.ts، وتشترك فيها المحركات الخمسة.">
          <ul className="space-y-3">
            {MODELS.map(([name, fields]) => (
              <li key={name}><p className="text-sm font-bold text-forest" dir="ltr">{name}</p><p className="text-xs leading-relaxed text-ink-soft" dir="ltr">{fields}</p></li>
            ))}
          </ul>
        </Panel>
      )}

      {tab === 'import' && (
        <>
          <Notice kind="verified" title="أداة تحقق تعمل فعلًا، ولا تحفظ شيئًا" className="mb-3">الصق ملف JSON أو ارفعه. تفحص الأداة البنية وسلامة النص (أن مقاطع الحفظ تعيد تكوين النص حرفيًا) ثم تعرض النتيجة. لا يُستورد شيء إلى التطبيق. دعم ملفات CSV مخطط له.</Notice>
          <div className="mb-2 flex flex-wrap gap-2">
            <Button size="sm" tone="cream" flat onClick={() => loadSample('hadith')}>مثال: نص حديث</Button>
            <Button size="sm" tone="cream" flat onClick={() => loadSample('education')}>مثال: درس تعليمي</Button>
            <Button size="sm" tone="cream" flat onClick={() => loadSample('broken')}>مثال فيه خطأ</Button>
            <Button size="sm" tone="cream" flat icon={<FileUp size={15} />} onClick={() => file.current?.click()}>ارفع ملفًا</Button>
            <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void f.text().then((t) => { setText(t); setOut(null) }); e.target.value = '' }} />
          </div>
          <TextArea value={text} onChange={(e) => { setText(e.target.value); setOut(null) }} dir="ltr" spellCheck={false} placeholder='{ "number": 16, "parts": [ … ], "segments": [ … ] }' className="min-h-44 font-mono text-xs" aria-label="محتوى ملف الاستيراد" />
          <Button block tone="forest" className="mt-2" disabled={!text.trim()} icon={<ShieldCheck size={18} />} onClick={() => setOut(validateImport(text))}>تحقق من الملف</Button>

          {out && (
            <div className="mt-3 space-y-2" aria-live="polite">
              {out.error && <div className="flex gap-2 rounded-2xl bg-[#fde3dc] p-3 text-sm text-coral-deep"><XCircle size={18} className="mt-0.5 shrink-0" aria-hidden />{out.error}</div>}
              {!out.error && <p className="px-1 text-sm font-bold text-forest">{ar(valid.length)} من {ar(out.results.length)} سجلات سليمة</p>}
              {out.results.map((r, i) => (
                <div key={i} className={cn('rounded-2xl p-3', r.issues.length ? 'bg-[#fde3dc]/70' : 'bg-mint')}>
                  <p className="flex items-center gap-2 text-sm font-bold text-forest">{r.issues.length ? <XCircle size={16} className="text-coral-deep" aria-hidden /> : <CheckCircle2 size={16} className="text-emerald" aria-hidden />}{r.label}{r.issues.length ? ` · ${ar(r.issues.length)} ملاحظات` : ' · سليم'}</p>
                  {r.issues.length === 0 && r.preview && <p className={cn('mt-1 text-forest', r.kind === 'hadith' ? 'hadith text-lg' : 'text-sm')}>{r.preview}</p>}
                  {r.issues.length > 0 && (
                    <ul className="mt-1 space-y-1">{r.issues.slice(0, 12).map((x, k) => <li key={k} className="text-xs leading-relaxed text-forest"><code className="rounded bg-paper px-1 text-[0.7rem]" dir="ltr">{x.path}</code> {x.message}</li>)}{r.issues.length > 12 && <li className="text-xs text-ink-soft">و{ar(r.issues.length - 12)} ملاحظات أخرى.</li>}</ul>
                  )}
                </div>
              ))}
              {valid.length > 0 && <p className="px-1 text-xs leading-relaxed text-ink-soft">السجلات السليمة جاهزة لدخول مسار المراجعة العلمية. لم يُحفظ منها شيء في التطبيق.</p>}
            </div>
          )}
        </>
      )}
    </PScreen>
  )
}
