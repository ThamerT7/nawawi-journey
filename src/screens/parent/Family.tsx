import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BadgeCheck, Check, ClipboardCheck, Gamepad2, Headphones, MessageCircleHeart, MessagesSquare, Mic, PartyPopper, RefreshCw } from 'lucide-react'
import { hadith } from '@/content'
import { discussionTopics } from '@/engines/adaptive'
import { dueHadiths } from '@/engines/srs'
import { milestoneProgress, sortMilestones } from '@/engines/rewards'
import { pendingAttempts, useStore } from '@/store'
import { Guide } from '@/art/Guide'
import { RecorderPanel, RecordingPlayer } from '@/ui/recording'
import { Button, Chip, Notice, Sheet, Tag, TextArea } from '@/ui/kit'
import { R } from '@/routes'
import { DAY, ar, cn, fmtDate, hadithCount } from '@/lib/util'
import { ChildTabs, NoChild, PScreen, Panel, useFamily } from './common'

/** «نتعلّم معًا» — the family section. The app supports the parent–child bond; it does not replace it. */
export function Family() {
  const nav = useNavigate()
  const { child, map, milestones, now, activity } = useFamily()
  const encouragements = useStore((s) => s.encouragements)
  const log = useStore((s) => s.logActivity)
  const [talk, setTalk] = useState(false)
  if (!child) return <NoChild />
  const pending = pendingAttempts(map)
  const due = dueHadiths(map, now)
  const topics = discussionTopics(map)
  const ready = sortMilestones(milestones).filter((m) => { const s = milestoneProgress(m, map).state; return s === 'ready' || s === 'approved' })
  const sent = encouragements.filter((e) => e.childId === child.id).sort((a, b) => b.at - a.at)
  const discussed = (n: number) => activity.some((a) => a.childId === child.id && a.type === 'family' && a.detail === 'discussion' && a.hadith === n && a.at >= now - 7 * DAY)

  const entries: { icon: React.ReactNode; title: string; hint: string; go: () => void; badge?: number }[] = [
    { icon: <Headphones size={22} />, title: 'استمع لطفلك', hint: pending.length ? `${ar(pending.length)} بانتظارك` : 'تسجيلات التسميع', go: () => nav(R.p.reviews), badge: pending.length },
    { icon: <ClipboardCheck size={22} />, title: 'اختبر طفلك', hint: 'جلسة وجهًا لوجه', go: () => nav(R.p.test) },
    { icon: <MessagesSquare size={22} />, title: 'ناقش الحديث معه', hint: topics.length ? `«${topics[0].title}»` : 'بعد بدء أول حديث', go: () => setTalk(true) },
    { icon: <Gamepad2 size={22} />, title: 'تحدي عائلي', hint: 'لعبة تعاونية معًا', go: () => nav(R.familyChallenge) },
    { icon: <RefreshCw size={22} />, title: 'جلسة مراجعة', hint: due.length ? `${hadithCount(due.length)} حان وقتها` : 'لا مراجعات مستحقة الآن', go: () => nav(R.reviewRun()), badge: due.length },
    { icon: <MessageCircleHeart size={22} />, title: 'رسالة تشجيع', hint: 'كلمة أو تسجيل بصوتك', go: () => nav(R.p.encourage) },
    { icon: <BadgeCheck size={22} />, title: 'اعتماد الحفظ', hint: 'من جدول الأحاديث', go: () => nav(pending.length ? R.p.reviews : R.p.matrix) },
    { icon: <PartyPopper size={22} />, title: 'احتفال بالإنجاز', hint: ready.length ? `${ar(ready.length)} مكافأة تنتظر` : 'المحطات والمكافآت', go: () => nav(R.p.rewards), badge: ready.length },
  ]

  return (
    <PScreen title="نتعلّم معًا" subtitle={`أنت و${child.name} على الطريق`}>
      <ChildTabs className="mb-3" />
      <div className="mb-3 flex items-center gap-3 rounded-3xl bg-forest p-4 text-cream">
        <Guide mood="wave" size={72} />
        <p className="text-sm leading-relaxed">أجمل ما في الرحلة أن تمشياها معًا. دقائق قليلة من الاستماع والحوار تثبّت الحفظ وتقرّب القلوب.</p>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {entries.map((e) => (
          <button key={e.title} onClick={e.go} className="relative flex min-h-28 flex-col items-start gap-2 rounded-3xl bg-paper p-3 text-start shadow-card transition active:scale-[0.98]">
            <span className="grid size-11 place-items-center rounded-2xl bg-mint text-forest">{e.icon}</span>
            <span><span className="block text-sm font-bold text-forest">{e.title}</span><span className="block text-xs leading-snug text-ink-soft">{e.hint}</span></span>
            {!!e.badge && <span className="absolute left-3 top-3 grid min-w-6 place-items-center rounded-full bg-coral px-1.5 py-0.5 text-xs font-bold text-white">{ar(e.badge)}</span>}
          </button>
        ))}
      </div>

      <Panel title="اقتراحات نقاش هذا الأسبوع" hint="من آخر ما تعلّمه طفلك." className="mt-4">
        {topics.length === 0 ? <p className="text-sm text-ink-soft">تظهر الاقتراحات بعد أن يبدأ {child.name} أول حديث.</p> : (
          <ul className="space-y-3">
            {topics.map((t) => (
              <li key={t.hadith} className="rounded-2xl bg-mint/40 p-3">
                <div className="mb-1 flex flex-wrap items-center gap-2"><p className="text-sm font-bold text-forest">الحديث {ar(t.hadith)}: {t.title}</p>{t.fromLesson ? <Tag kind="demo">أسئلة تجريبية</Tag> : <Tag kind="placeholder">أسئلة عامة</Tag>}</div>
                <ul className="space-y-1">{t.prompts.map((q) => <li key={q} className="text-sm leading-relaxed text-forest">• {q}</li>)}</ul>
                {discussed(t.hadith)
                  ? <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-deep"><Check size={14} aria-hidden />تناقشتما فيه هذا الأسبوع</p>
                  : <Button size="sm" tone="cream" flat className="mt-2" onClick={() => log('family', t.hadith, 'discussion')}>تناقشنا فيه</Button>}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="رسائلك لطفلك" action={<Button size="sm" tone="sun" onClick={() => nav(R.p.encourage)}>رسالة جديدة</Button>}>
        {sent.length === 0 ? <p className="text-sm text-ink-soft">لم ترسل رسالة تشجيع بعد.</p> : (
          <ul className="space-y-2">
            {sent.slice(0, 5).map((e) => (
              <li key={e.id} className="rounded-2xl bg-mint/40 p-3">
                <p className="text-sm leading-relaxed text-forest">{e.text || 'رسالة صوتية'}</p>
                {e.voiceId && <div className="mt-2"><RecordingPlayer id={e.voiceId} /></div>}
                <p className="mt-1 text-[0.7rem] text-ink-soft">{fmtDate(e.at)} · {e.seenAt ? 'رآها طفلك' : 'لم تُفتح بعد'}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Sheet open={talk} onClose={() => setTalk(false)} title="ناقش الحديث معه" tall>
        {topics.length === 0 ? <p className="pb-4 text-sm text-ink-soft">تظهر الأسئلة بعد أن يبدأ {child.name} أول حديث.</p> : (
          <div className="space-y-3 pb-4">
            <p className="text-sm leading-relaxed text-ink-soft">اختر وقتًا هادئًا، ودع {child.name} يتكلم أكثر مما تتكلم. لا توجد إجابة تُصحَّح هنا؛ الغاية أن يفكر في المعنى.</p>
            {topics.map((t) => (
              <div key={t.hadith} className="rounded-3xl bg-paper p-4 shadow-card">
                <p className="mb-2 text-sm font-bold text-forest">الحديث {ar(t.hadith)}: {t.title}</p>
                <p className="hadith mb-2 text-lg text-forest">{hadith(t.hadith).segments.find((s) => s.kind === 'matn')?.text}…</p>
                <ul className="space-y-1.5">{t.prompts.map((q) => <li key={q} className="text-sm leading-relaxed text-forest">• {q}</li>)}</ul>
              </div>
            ))}
            <Notice kind="demo" title="أسئلة النقاش تجريبية">تُراجَع علميًا وتربويًا قبل أي إصدار.</Notice>
          </div>
        )}
      </Sheet>
    </PScreen>
  )
}

const SUGGESTIONS = ['أنا فخور بمثابرتك يا بطل، وأسأل الله أن يجعل ما تعلمته نورًا في حياتك.', 'رأيت اجتهادك اليوم وفرحت به كثيرًا.', 'كل حديث تحفظه خطوة جميلة. استمر!']

/** Write or record an encouraging message. Optionally attach the voice to a reward so it unlocks with it. */
export function Encourage() {
  const nav = useNavigate()
  const { child, milestones } = useFamily()
  const add = useStore((s) => s.addEncouragement)
  const upsert = useStore((s) => s.upsertMilestone)
  const [text, setText] = useState('')
  const [voiceId, setVoiceId] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [attach, setAttach] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  if (!child) return <NoChild />
  const open = sortMilestones(milestones).filter((m) => !m.deliveredAt)
  const send = () => {
    add(text.trim(), voiceId)
    const m = milestones.find((x) => x.id === attach)
    if (m) upsert({ ...m, voiceMessageId: voiceId ?? m.voiceMessageId, message: text.trim() || m.message })
    setSent(true)
  }

  if (sent) return (
    <PScreen title="وصلت رسالتك" back={R.p.family}>
      <div className="grid place-items-center gap-3 py-8 text-center">
        <Guide mood="cheer" size={120} />
        <p className="font-display text-2xl font-extrabold text-forest">كلمة طيبة في طريقها إلى {child.name}</p>
        <p className="max-w-xs text-sm leading-relaxed text-ink-soft">{attach ? 'ستُفتح مع المكافأة التي اخترتها عند وصوله إليها، وهي محفوظة أيضًا في رسائلك.' : `سيجدها ${child.name} في وضع الطفل.`}</p>
      </div>
      <div className="grid gap-2"><Button tone="forest" onClick={() => { setText(''); setVoiceId(null); setRecording(false); setAttach(null); setSent(false) }}>رسالة أخرى</Button><Button tone="cream" onClick={() => nav(R.p.family)}>العودة</Button></div>
    </PScreen>
  )

  return (
    <PScreen title="رسالة تشجيع" subtitle={`إلى ${child.name}`} back={R.p.family} footer={<Button block size="lg" tone="forest" disabled={!text.trim() && !voiceId} onClick={send}>أرسل الرسالة</Button>}>
      <Panel title="اكتب كلمتك">
        <TextArea value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب ما في قلبك…" />
        <div className="mt-2 flex flex-col gap-1.5">
          {SUGGESTIONS.map((s) => <button key={s} onClick={() => setText(s)} className="min-h-11 rounded-2xl bg-mint/60 px-3 py-2 text-start text-xs leading-relaxed text-forest active:bg-mint">{s}</button>)}
        </div>
      </Panel>

      <Panel title="أو بصوتك" hint="صوتك أقرب إلى قلبه من أي كلمة مكتوبة. يبقى التسجيل على هذا الجهاز.">
        {voiceId ? (
          <div className="space-y-2"><RecordingPlayer id={voiceId} /><Button size="sm" tone="cream" flat icon={<Mic size={16} />} onClick={() => { setVoiceId(null); setRecording(true) }}>سجّل من جديد</Button></div>
        ) : recording ? (
          <RecorderPanel kind="encouragement" allowSkip={false} saveLabel="استخدم هذا التسجيل" onSaved={(t) => { setVoiceId(t.recordingId); setRecording(false) }} />
        ) : (
          <Button tone="sun" icon={<Mic size={18} />} onClick={() => setRecording(true)}>سجّل رسالة صوتية</Button>
        )}
      </Panel>

      <Panel title="متى تصله؟" hint="يمكنك ربطها بمكافأة لتُفتح معها عند الإنجاز.">
        <div className="flex flex-wrap gap-2" role="radiogroup">
          <Chip active={attach === null} onClick={() => setAttach(null)}>الآن</Chip>
          {open.map((m) => <Chip key={m.id} active={attach === m.id} onClick={() => setAttach(m.id)} className={cn(attach !== m.id && 'bg-paper shadow-card')}>مع «{m.rewardName || m.title}»</Chip>)}
        </div>
      </Panel>
    </PScreen>
  )
}
