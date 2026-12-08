import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { BadgeCheck, ChevronLeft, Headphones, Mic, Sprout } from 'lucide-react'
import type { RecallVerdict, UnderstandingVerdict } from '@/domain/types'
import { HADITHS, hadith, scopeSegments } from '@/content'
import { get, statusOf } from '@/engines/progress'
import { milestoneProgress, sortMilestones } from '@/engines/rewards'
import { pendingAttempts, useStore } from '@/store'
import { Guide } from '@/art/Guide'
import { StatusBadge } from '@/ui/hadith'
import { RecorderPanel, RecordingPlayer } from '@/ui/recording'
import { Button, Empty, Notice, Tag, TextArea } from '@/ui/kit'
import { R } from '@/routes'
import { ar, cn } from '@/lib/util'
import { ChildTabs, ChoiceList, NoChild, PScreen, Panel, RECALL, SELF_RATING, UNDERSTANDING, fmtDateTime, useFamily } from './common'

/** Recitations waiting for a parent to listen. */
export function Reviews() {
  const nav = useNavigate()
  const { child, map } = useFamily()
  if (!child) return <NoChild />
  const pending = pendingAttempts(map)
  return (
    <PScreen title="استمع لطفلك" subtitle={pending.length ? `${ar(pending.length)} بانتظار استماعك` : 'لا شيء بانتظارك الآن'}>
      <ChildTabs className="mb-3" />
      {pending.length === 0 ? (
        <Empty title="لا توجد تسميعات بانتظارك" art={<Guide mood="calm" size={96} />}>
          حين يسمّع {child.name} حديثًا من وضع الطفل ستجده هنا لتستمع إليه وتعتمده. ويمكنك دائمًا أن تختبره وجهًا لوجه.
          <div className="mt-4"><Button tone="forest" onClick={() => nav(R.p.test)}>اختبر طفلك الآن</Button></div>
        </Empty>
      ) : (
        <ul className="space-y-2">
          {pending.map(({ hadith: n, attempt: a }) => {
            const h = hadith(n)
            return (
              <li key={a.id}>
                <button onClick={() => nav(R.p.reviewAttempt(n, a.id))} className="flex w-full items-center gap-3 rounded-3xl bg-paper p-3 text-start shadow-card transition active:scale-[0.99]">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sun text-forest"><Headphones size={22} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-forest">الحديث {ar(n)}: {h.title}</span>
                    <span className="block text-xs text-ink-soft">{fmtDateTime(a.at)} · {SELF_RATING[a.selfRating]}</span>
                    <span className="mt-1 flex gap-1.5">{a.hasAudio ? <Tag kind="verified">تسجيل صوتي</Tag> : a.demo ? <Tag kind="sim">محاولة تجريبية بلا صوت</Tag> : <Tag kind="offline">دون تسجيل</Tag>}</span>
                  </span>
                  <ChevronLeft size={18} className="shrink-0 text-ink-soft/60" aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </PScreen>
  )
}

/** Journey C: listen, compare with the verified text, then approve or recommend more practice. */
export function ReviewAttempt() {
  const nav = useNavigate()
  const params = useParams()
  const n = Number(params.n)
  const { child, map, milestones, now } = useFamily()
  const verdict = useStore((s) => s.parentVerdict)
  const retention = useStore((s) => s.settings.retention)
  const deleteRecording = useStore((s) => s.deleteRecording)
  const [recall, setRecall] = useState<RecallVerdict | undefined>()
  const [understanding, setUnderstanding] = useState<UnderstandingVerdict | undefined>()
  const [note, setNote] = useState('')
  const [voice, setVoice] = useState(false)
  const [voiceSaved, setVoiceSaved] = useState(false)
  const [done, setDone] = useState<RecallVerdict | null>(null)
  if (!child) return <NoChild />
  if (!Number.isInteger(n) || n < 1 || n > HADITHS.length) return <Navigate to={R.p.reviews} replace />
  const h = hadith(n)
  const p = get(map, n)
  const a = p.attempts.find((x) => x.id === params.attemptId)
  if (!a) return <Navigate to={R.p.reviews} replace />

  if (done) {
    const good = done === 'accurate' || done === 'minor'
    const others = pendingAttempts(map)
    const ready = sortMilestones(milestones).filter((m) => milestoneProgress(m, map).state === 'ready')
    return (
      <PScreen title={good ? 'تم اعتماد الحفظ' : 'سُجّلت توصيتك'} subtitle={`الحديث ${ar(n)}: ${h.title}`} back={R.p.reviews}>
        <div className="grid place-items-center gap-3 py-6 text-center">
          <Guide mood={good ? 'cheer' : 'happy'} size={120} />
          <p className="font-display text-2xl font-extrabold text-forest">{good ? `بارك الله في ${child.name}` : 'خطوة على الطريق'}</p>
          <p className="max-w-xs text-sm leading-relaxed text-ink-soft">{good ? 'حُدّث تقدمه فورًا، وبدأ جدول المراجعة لهذا الحديث.' : `سيجد ${child.name} أن الحديث يحتاج إلى تدريب إضافي. ما اكتمل من قبل وما استُحق من مكافآت باقٍ كما هو.`}</p>
          <StatusBadge status={statusOf(p, child.plan, h, now)} />
        </div>
        {ready.map((m) => (
          <div key={m.id} className="mb-2 flex items-center gap-3 rounded-3xl bg-sun p-4 text-forest">
            <BadgeCheck size={24} className="shrink-0" aria-hidden />
            <p className="min-w-0 flex-1 text-sm font-bold">اكتملت شروط «{m.rewardName || m.title}». المكافأة جاهزة لاعتمادك.</p>
            <Button size="sm" tone="forest" onClick={() => nav(R.p.reward(m.id))}>راجع</Button>
          </div>
        ))}
        <div className="grid gap-2">
          {others.length > 0 && <Button onClick={() => { setDone(null); setRecall(undefined); setUnderstanding(undefined); setNote(''); setVoice(false); setVoiceSaved(false); nav(R.p.reviewAttempt(others[0].hadith, others[0].attempt.id), { replace: true }) }}>التسميع التالي ({ar(others.length)})</Button>}
          <Button tone="cream" onClick={() => nav(R.p.hadith(n))}>تفاصيل هذا الحديث</Button>
          <Button tone="ghost" onClick={() => nav(R.parent)}>العودة للوحة المتابعة</Button>
        </div>
      </PScreen>
    )
  }

  const segs = scopeSegments(h, child.plan.scope)
  const submit = () => {
    if (!recall) return
    verdict(n, a.id, { recall, understanding, note: note.trim() || undefined })
    if (retention === 'delete-after-approval' && a.recordingId && (recall === 'accurate' || recall === 'minor')) deleteRecording(a.recordingId)
    setDone(recall)
  }

  return (
    <PScreen
      title="استمع واعتمد"
      subtitle={`${child.name} · الحديث ${ar(n)}: ${h.title}`}
      back={R.p.reviews}
      footer={<Button block size="lg" tone="forest" disabled={!recall} onClick={submit}>{!recall ? 'اختر ما سمعت أولًا' : recall === 'accurate' || recall === 'minor' ? 'اعتمد الحفظ' : 'أوصِ بمزيد من التدريب'}</Button>}
    >
      <Panel title="١ · استمع" hint={`${fmtDateTime(a.at)} · ${SELF_RATING[a.selfRating]}`}>
        <RecordingPlayer id={a.recordingId} demo={a.demo} />
      </Panel>

      <Panel title="٢ · قارن بالنص الموثّق" hint={child.plan.scope === 'main' ? 'المطلوب بحسب خطتكم: نص الحديث فقط.' : 'المطلوب بحسب خطتكم: الحديث مع الراوي والتخريج.'} action={<Tag kind="verified" />}>
        <ol className="space-y-1.5">
          {segs.map((i, k) => {
            const missed = a.selfMissed.includes(i)
            return (
              <li key={i} className={cn('flex gap-2 rounded-2xl p-2', missed ? 'bg-[#fdf0cc] ring-2 ring-sun-deep/50' : 'bg-mint/30')}>
                <span className="font-display mt-2 w-5 shrink-0 text-center text-xs font-bold text-ink-soft">{ar(k + 1)}</span>
                <span className="min-w-0 flex-1">
                  <span className="hadith block text-xl text-forest">{h.segments[i].text}</span>
                  {missed && <span className="text-[0.7rem] font-semibold text-[#8a6410]">علّم عليه {child.name} أنه يحتاج تدريبًا</span>}
                </span>
              </li>
            )
          })}
        </ol>
        <Notice kind="offline" title="التقييم الآلي للتسميع غير متصل" className="mt-3">القرار هنا لك أنت. لا يوجد محرك تعرّف على الكلام في هذا النموذج.</Notice>
      </Panel>

      <Panel title="٣ · ماذا سمعت؟">
        <ChoiceList value={recall} onChange={setRecall} options={RECALL} />
      </Panel>

      <Panel title="٤ · هل ظهر الفهم؟" hint="اختياري. اسأله: ماذا يعلّمنا هذا الحديث؟">
        <ChoiceList value={understanding} onChange={setUnderstanding} options={UNDERSTANDING} columns={2} />
        {h.education && <p className="mt-2 flex gap-2 text-xs leading-relaxed text-ink-soft"><Sprout size={14} className="mt-0.5 shrink-0 text-emerald" aria-hidden />سؤال مقترح: {h.education.discussion[0]}</p>}
      </Panel>

      <Panel title="٥ · كلمة منك" hint="اختيارية وتبقى في سجل الحديث.">
        <TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="مثال: أحسنت! لنراجع المقطع الأخير معًا غدًا." />
        {voiceSaved ? (
          <p className="mt-2 flex items-center gap-2 rounded-2xl bg-mint p-3 text-sm font-semibold text-emerald-deep"><BadgeCheck size={18} aria-hidden />حُفظت ملاحظتك الصوتية على هذا الجهاز.</p>
        ) : voice ? (
          <div className="mt-3 rounded-2xl bg-mint/40 p-3"><RecorderPanel kind="feedback" hadith={n} allowSkip={false} saveLabel="احفظ الملاحظة الصوتية" onSaved={() => setVoiceSaved(true)} /></div>
        ) : (
          <Button size="sm" tone="cream" className="mt-2" icon={<Mic size={16} />} onClick={() => setVoice(true)}>أضف ملاحظة صوتية</Button>
        )}
      </Panel>
      {retention === 'delete-after-approval' && a.recordingId && <p className="px-1 text-xs text-ink-soft">بحسب إعدادات الخصوصية، يُحذف التسجيل من الجهاز بعد اعتماد الحفظ.</p>}
    </PScreen>
  )
}
