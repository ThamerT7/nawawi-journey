import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { BadgeCheck, CalendarClock, ClipboardCheck, Headphones, ShieldCheck, TriangleAlert } from 'lucide-react'
import type { RecallVerdict } from '@/domain/types'
import { DIFFICULTY_LABEL, HADITHS, THEMES, hadith, worldOf } from '@/content'
import { DIM_LABEL, DIM_LEVEL_LABEL, STEPS, dims, get, isMemorized, remaining, statusOf, type Dims } from '@/engines/progress'
import { RESULT_META, intervalLabel } from '@/engines/srs'
import { useStore } from '@/store'
import { DimDot, HadithParts, StatusBadge } from '@/ui/hadith'
import { RecordingPlayer } from '@/ui/recording'
import { Button, Chip, Notice, Sheet, Tag, TextArea } from '@/ui/kit'
import { R } from '@/routes'
import { ar, cn, fmtDate, relDay } from '@/lib/util'
import { ATTEMPT_STATUS, ChoiceList, NoChild, PScreen, Panel, RECALL, SELF_RATING, fmtDateTime, recallLabel, understandingLabel, useFamily } from './common'

/** One hadith, as the parent sees it: verified text, evidence, history, and the decisions only a parent makes. */
export function HadithDetail() {
  const nav = useNavigate()
  const n = Number(useParams().n)
  const { child, map, now } = useFamily()
  const verdict = useStore((s) => s.parentVerdict)
  const [approve, setApprove] = useState(false)
  const [recall, setRecall] = useState<RecallVerdict | undefined>()
  const [note, setNote] = useState('')
  if (!child) return <NoChild />
  if (!Number.isInteger(n) || n < 1 || n > HADITHS.length) return <Navigate to={R.p.matrix} replace />

  const h = hadith(n)
  const p = get(map, n)
  const d = dims(p, h, now)
  const status = statusOf(p, child.plan, h, now)
  const left = p.startedAt ? remaining(p, child.plan, h) : []
  const hard = Object.entries(p.segLapses).filter(([, c]) => c > 0).sort((a, b) => b[1] - a[1])
  const attempts = [...p.attempts].sort((a, b) => b.at - a.at)
  const quizById = new Map([...h.meaningQuiz, ...h.applyQuiz].map((q) => [q.id, q.prompt]))
  const feedback = [p.parent.note, ...attempts.map((a) => a.parentNote)].filter((x): x is string => !!x)
  const submitApproval = () => { if (!recall) return; verdict(n, null, { recall, note: note.trim() || undefined }); setApprove(false); setRecall(undefined); setNote('') }

  return (
    <PScreen title={`الحديث ${ar(n)}`} subtitle={`${h.title} · ${worldOf(n).name}`} back={R.p.matrix}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <StatusBadge status={status} />
        <Chip>{DIFFICULTY_LABEL[h.difficulty]} · {ar(h.mainWordCount)} كلمة</Chip>
        <Chip>رواه {h.narrator}</Chip>
      </div>

      {h.parentGuidance && (
        <div className="mb-3 flex gap-3 rounded-2xl bg-[#fdf0cc] p-3 text-[#6b4d0a]" role="note">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
          <div><p className="text-sm font-bold">يحتاج إلى مرافقتك</p><p className="mt-0.5 text-[0.8rem] leading-relaxed">{h.parentGuidance}</p></div>
        </div>
      )}

      <Panel title="النص الموثّق" action={<Tag kind="verified" />}>
        <HadithParts h={h} scope="full" size="sm" />
        <div className="mt-3 space-y-1 border-t border-cream-deep pt-3 text-xs leading-relaxed text-ink-soft">
          <p className="flex items-center gap-1.5"><ShieldCheck size={14} className={h.verification.wordsMatchSource ? 'text-emerald' : 'text-coral-deep'} aria-hidden />{h.verification.wordsMatchSource ? 'الألفاظ مطابقة للمصدر الرقمي كلمةً كلمة' : 'لم تجتز مطابقة المصدر'}</p>
          <p className="flex items-center gap-1.5"><ShieldCheck size={14} className={h.verification.crossCheckedSecondSource ? 'text-emerald' : 'text-coral-deep'} aria-hidden />{h.verification.crossCheckedSecondSource ? 'مطابق لمصدر رقمي ثانٍ' : 'لم يُطابق بمصدر ثانٍ'}</p>
          <p className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-ink-soft/50" aria-hidden />{h.verification.scholarReviewed ? 'راجعه مختص' : 'بانتظار المراجعة العلمية على طبعة محققة'}</p>
          {h.books.length > 0 && <p>المصادر المذكورة في التخريج: {h.books.join('، ')}.</p>}
          <p>يحفظ {child.name} {child.plan.scope === 'main' ? 'نص الحديث فقط' : 'الحديث كاملًا مع الراوي والتخريج'} بحسب خطتكم.</p>
          {h.themes.length > 0 && <p>موضوعات مقترحة (تصنيف تجريبي بانتظار المراجعة): {h.themes.map((t) => THEMES[t].label).join('، ')}.</p>}
        </div>
      </Panel>

      <Panel title="الأبعاد الأربعة" hint="كل بعد يُقيَّم على حدة. ما لم يُقيَّم يظهر كذلك.">
        <div className="grid grid-cols-2 gap-2">
          {(Object.keys(DIM_LABEL) as (keyof Dims)[]).map((k) => (
            <div key={k} className="flex items-center gap-2.5 rounded-2xl bg-mint/50 p-2.5">
              <DimDot dim={k} level={d[k]} size={34} />
              <div className="min-w-0"><p className="text-sm font-bold text-forest">{DIM_LABEL[k]}</p><p className="truncate text-[0.7rem] text-ink-soft">{DIM_LEVEL_LABEL[d[k]]}</p></div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2.5 rounded-2xl bg-mint/50 p-2.5">
          <BadgeCheck size={22} className={p.parent.verified ? 'text-emerald' : 'text-forest/25'} aria-hidden />
          <p className="text-sm text-forest">{p.parent.verified ? `اعتمدتَ حفظه${p.parent.at ? ` في ${fmtDate(p.parent.at)}` : ''}` : 'لم يُعتمد من الوالدين بعد'}</p>
        </div>
        {left.length > 0 && <p className="mt-3 text-xs leading-relaxed text-ink-soft">بقي ليكتمل بحسب خطتكم: {left.join('، ')}.</p>}
      </Panel>

      <Panel title="قرارات الوالدين">
        <p className="mb-1.5 text-xs font-semibold text-ink-soft">الفهم: {understandingLabel(p.parent.understanding)}</p>
        <div className="grid grid-cols-2 gap-2">
          <Button size="sm" tone={p.parent.understanding === 'shown' ? 'emerald' : 'cream'} onClick={() => verdict(n, null, { understanding: 'shown' })}>أظهر الفهم</Button>
          <Button size="sm" tone={p.parent.understanding === 'needs' ? 'sun' : 'cream'} onClick={() => verdict(n, null, { understanding: 'needs' })}>يحتاج شرحًا</Button>
        </div>
        {h.meaningQuiz.length === 0 && <p className="mt-2 text-xs leading-relaxed text-ink-soft">درس هذا الحديث قيد الإعداد، لذلك يُقيَّم فهمه معك لا داخل التطبيق.</p>}
        <div className="mt-3 grid gap-2">
          <Button tone="forest" icon={<BadgeCheck size={18} />} onClick={() => setApprove(true)}>{p.parent.verified ? 'تحديث اعتماد الحفظ' : 'اعتماد الحفظ يدويًا'}</Button>
          <Button tone="cream" icon={<ClipboardCheck size={18} />} onClick={() => nav(`${R.p.test}?h=${n}`)}>اختبره في هذا الحديث</Button>
        </div>
      </Panel>

      <Panel title="محاولات التسميع" hint={attempts.length ? `${ar(attempts.length)} محاولة مسجّلة` : undefined}>
        {attempts.length === 0 ? <p className="text-sm text-ink-soft">لم يسمّع {child.name} هذا الحديث داخل التطبيق بعد.</p> : (
          <ul className="space-y-3">
            {attempts.map((a) => (
              <li key={a.id} className="rounded-2xl bg-mint/40 p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-forest">{fmtDateTime(a.at)}</span>
                  <span className={cn('rounded-full px-2.5 py-1 text-[0.7rem] font-bold', a.status === 'approved' ? 'bg-emerald text-white' : a.status === 'pending' ? 'bg-sun text-forest' : 'bg-lavender-soft text-[#5b4bb0]')}>{ATTEMPT_STATUS[a.status]}</span>
                </div>
                <RecordingPlayer id={a.recordingId} demo={a.demo} />
                <p className="mt-2 text-xs text-ink-soft">{SELF_RATING[a.selfRating]}{a.selfMissed.length ? ` · علّم على ${ar(a.selfMissed.length)} مقاطع` : ''}{a.parentVerdict ? ` · تقييمك: ${recallLabel(a.parentVerdict)}` : ''}</p>
                {a.parentNote && <p className="mt-1 text-xs text-forest">ملاحظتك: {a.parentNote}</p>}
                {a.status === 'pending' && <Button size="sm" className="mt-2" icon={<Headphones size={16} />} onClick={() => nav(R.p.reviewAttempt(n, a.id))}>استمع واعتمد</Button>}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="المقاطع التي تحتاج عناية" hint="من تعثرات الطفل الفعلية في مختبر الحفظ والتسميع.">
        {hard.length === 0 ? <p className="text-sm text-ink-soft">لا تعثرات مسجّلة.</p> : (
          <ul className="space-y-2">
            {hard.slice(0, 6).map(([i, c]) => (
              <li key={i} className="rounded-2xl bg-[#fde3dc]/60 p-3">
                <p className="hadith text-lg text-forest">{h.segments[Number(i)]?.text ?? '—'}</p>
                <p className="text-[0.7rem] text-coral-deep">تعثّر {ar(c)} {c === 1 ? 'مرة' : 'مرات'}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="الفهم والتطبيق">
        <ul className="space-y-1.5 text-sm text-forest">
          <li>أسئلة الفهم: {h.meaningQuiz.length === 0 ? 'لا توجد أسئلة معتمدة بعد لهذا الحديث' : p.understanding.passed ? `اجتازها${p.understanding.attempts > 1 ? ` بعد ${ar(p.understanding.attempts)} محاولات` : ''}` : p.understanding.attempts ? `حاول ${ar(p.understanding.attempts)} ${p.understanding.attempts === 1 ? 'مرة' : 'مرات'} ولم يجتزها بعد` : 'لم يجرّبها بعد'}</li>
          <li>موقف تطبيقي: {h.applyQuiz.length === 0 ? 'غير متوفر بعد' : p.application.scenarioPassed ? 'اختار تصرفًا مناسبًا' : 'لم يُقيَّم بعد'}</li>
          <li>نشاط «سُنّتي اليوم»: {p.application.challengeDone ? 'قال إنه أتمّه' : 'لم يُسجَّل'}</li>
        </ul>
        {p.application.reflection && <p className="mt-2 rounded-2xl bg-mint/50 p-3 text-sm leading-relaxed text-forest">كتب {child.name}: «{p.application.reflection}»</p>}
        {p.understanding.errors.length > 0 && (
          <div className="mt-2">
            <p className="text-xs font-semibold text-ink-soft">أسئلة احتاجت محاولة ثانية:</p>
            <ul className="mt-1 list-inside list-disc text-xs leading-relaxed text-ink-soft">{p.understanding.errors.map((e) => <li key={e}>{quizById.get(e) ?? e}</li>)}</ul>
          </div>
        )}
        <p className="mt-2 text-[0.7rem] text-ink-soft">نقيّم الفهم والمشاركة التعليمية فقط. التطبيق لا يقيس إيمان الطفل ولا أخلاقه.</p>
      </Panel>

      <Panel title="جدول التثبيت" action={<CalendarClock size={18} className="text-ink-soft" aria-hidden />}>
        {!isMemorized(p) ? <p className="text-sm text-ink-soft">يبدأ جدول المراجعة بعد أول حفظ.</p> : (
          <>
            <p className="text-sm text-forest">المراجعة القادمة: <b>{p.retention.dueAt ? (p.retention.dueAt <= now ? 'حان وقتها' : relDay(p.retention.dueAt, now)) : '—'}</b> · الفاصل الحالي: {intervalLabel(p.retention.intervalIndex)}</p>
            {p.retention.reviews.length === 0 ? <p className="mt-1 text-xs text-ink-soft">لم تُسجَّل مراجعات بعد.</p> : (
              <ul className="mt-2 space-y-1">
                {[...p.retention.reviews].reverse().slice(0, 6).map((r, i) => (
                  <li key={i} className="flex items-center justify-between rounded-xl bg-mint/40 px-3 py-1.5 text-xs text-forest"><span>{fmtDate(r.at)} · {r.by === 'parent' ? 'مع الوالدين' : 'ذاتية'}</span><span className="font-semibold">{RESULT_META[r.result].label}</span></li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-[0.7rem] text-ink-soft">الحاجة إلى مراجعة لا تلغي ما اكتمل ولا تسحب مكافأة مستحقة.</p>
          </>
        )}
      </Panel>

      <Panel title="سجل التعلّم">
        {!p.startedAt ? <p className="text-sm text-ink-soft">لم يبدأ {child.name} هذه المحطة بعد.</p> : (
          <ol className="space-y-1">
            {STEPS.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 text-sm">
                <span className={cn('grid size-6 shrink-0 place-items-center rounded-full text-[0.65rem] font-bold', p.steps[s.id] ? 'bg-emerald text-white' : 'border-2 border-dashed border-forest/25 text-forest/40')}>{ar(i + 1)}</span>
                <span className={cn('flex-1', p.steps[s.id] ? 'text-forest' : 'text-ink-soft')}>{s.label}</span>
                <span className="text-xs text-ink-soft">{p.steps[s.id] ? fmtDate(p.steps[s.id] as number) : 'لم تُنجز'}</span>
              </li>
            ))}
          </ol>
        )}
        {p.completedAt && <p className="mt-2 text-xs text-emerald-deep">اكتمل في {fmtDate(p.completedAt)}.</p>}
      </Panel>

      {feedback.length > 0 && (
        <Panel title="ملاحظاتك السابقة">
          <ul className="space-y-1.5">{feedback.map((f, i) => <li key={i} className="rounded-2xl bg-mint/40 p-3 text-sm leading-relaxed text-forest">{f}</li>)}</ul>
        </Panel>
      )}

      <Sheet open={approve} onClose={() => setApprove(false)} title="اعتماد الحفظ بعد الاستماع المباشر">
        <Notice kind="verified" title="استمع لطفلك ثم اختر ما سمعت" className="mb-3">الاعتماد اليدوي يسجَّل باسمك في تاريخ الحديث.</Notice>
        <ChoiceList value={recall} onChange={setRecall} options={RECALL} />
        <TextArea className="mt-3" value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة اختيارية تبقى في السجل" />
        <Button block className="mt-3" disabled={!recall} onClick={submitApproval}>حفظ القرار</Button>
      </Sheet>
    </PScreen>
  )
}
