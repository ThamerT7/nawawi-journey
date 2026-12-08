import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BadgeCheck, Bot, ChevronDown, GraduationCap, Mic, RotateCcw, Target, UserCheck } from 'lucide-react'
import { scopeSegments, type Hadith } from '@/content'
import type { ChildProfile } from '@/domain/types'
import { isMemorized } from '@/engines/progress'
import { useHadithProgress, useStore } from '@/store'
import { R } from '@/routes'
import { ar, cn } from '@/lib/util'
import { GuideSays } from '@/art/Guide'
import { Words } from '@/ui/hadith'
import { Button, Card, Notice, Tag } from '@/ui/kit'
import { RecorderPanel, RecordingPlayer, type SavedTake } from '@/ui/recording'
import { StepShell } from './shared'
import { GUIDE, GUIDE_SAY } from '@/content/speech-static'

/**
 * «سمّع لي» — the child recites from memory and the app records.
 * No speech-recognition engine is connected, so the app never claims to have judged the recitation:
 * the child checks against the text, and a parent listens and approves.
 */
export function ReciteStep({ h, child }: { h: Hadith; child: ChildProfile }) {
  const nav = useNavigate()
  const p = useHadithProgress(h.number)
  const submitRecitation = useStore((s) => s.submitRecitation)
  const deleteRecording = useStore((s) => s.deleteRecording)
  const segs = useMemo(() => scopeSegments(h, child.plan.scope), [h, child.plan.scope])
  const [stage, setStage] = useState<'intro' | 'record' | 'check'>('intro')
  const [take, setTake] = useState<SavedTake | null>(null)
  const [missed, setMissed] = useState<number[]>([])
  const [explain, setExplain] = useState(false)
  const last = p.attempts[p.attempts.length - 1]
  const young = child.age <= 8
  const ratio = missed.length / Math.max(1, segs.length)
  const rating = missed.length === 0 ? 'all' : ratio <= 0.34 ? 'most' : 'some'
  const improved = last && missed.length < last.selfMissed.length
  const feedback = rating === 'all' ? `أحسنت يا ${child.name}، سمّعت الحديث كله!` : rating === 'most' ? GUIDE.reciteMost : GUIDE.reciteSome

  const retake = () => { if (take?.recordingId) deleteRecording(take.recordingId); setTake(null); setMissed([]); setStage('record') }
  const send = () => {
    submitRecitation(h.number, { recordingId: take?.recordingId ?? null, hasAudio: !!take?.hasAudio, selfMissed: missed, selfRating: rating })
    nav(R.hadithDone(h.number))
  }

  return (
    <StepShell h={h} step="recite">
      {stage === 'intro' && (
        <>
          <GuideSays mood="listen" say={young ? GUIDE_SAY.reciteYoung : GUIDE_SAY.reciteReady}>{young ? `${child.name}، اجلس بجانب أحد والديك وسمّع له الحديث من حفظك. أنا أستمع!` : `جاهز يا ${child.name}؟ سمّع الحديث من حفظك دون أن تنظر إلى النص.`}</GuideSays>
          <Card className="mt-1">
            <p className="font-display font-extrabold text-forest">المطلوب في التسميع</p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">{child.plan.scope === 'full' ? 'الحديث كاملًا: الراوي ثم نص الحديث ثم التخريج، كما اختار والداك.' : 'نص الحديث فقط، دون ذكر الراوي والتخريج، كما اختار والداك.'}</p>
            <p className="mt-2 text-sm text-ink-soft">{ar(segs.length)} مقاطع{isMemorized(p) ? ' · سبق أن سمّعته، وهذه محاولة جديدة' : ''}</p>
          </Card>
          {!p.steps.memorize && <Notice kind="placeholder" title="لم تُكمل مختبر الحفظ بعد" className="mt-2">تستطيع التسميع الآن، أو العودة لخطوة «أحفظ» أولًا.</Notice>}
          <Button block size="lg" className="mt-4" icon={<Mic size={20} />} onClick={() => setStage('record')}>أنا جاهز</Button>
        </>
      )}

      {stage === 'record' && (
        <>
          <div className="grid min-h-32 place-items-center rounded-3xl border-2 border-dashed border-forest/20 bg-paper/60 p-5 text-center">
            <div><p className="font-display text-2xl font-extrabold text-forest">«{h.title}»</p><p className="mt-1 text-sm text-ink-soft">النص مخفي. سمّع من حفظك.</p></div>
          </div>
          <div className="mt-4 rounded-3xl bg-paper p-4 shadow-card">
            <RecorderPanel kind="recitation" hadith={h.number} saveLabel="انتهيت، لنتأكد معًا" onSaved={(t) => { setTake(t); setStage('check') }} />
          </div>
          <p className="mt-3 text-center text-xs leading-relaxed text-ink-soft">يبقى تسجيلك على هذا الجهاز فقط، ويسمعه والداك من «رفيق الطريق».</p>
        </>
      )}

      {stage === 'check' && (
        <>
          {take?.hasAudio && <div className="mb-3"><p className="mb-1.5 text-xs font-semibold text-ink-soft">استمع لتسجيلك</p><RecordingPlayer id={take.recordingId} /></div>}
          <p className="font-display text-lg font-extrabold text-forest">قارن مع النص</p>
          <p className="text-sm text-ink-soft">اضغط على أي مقطع نسيته أو أخطأت فيه. لا بأس، هكذا نعرف ما نتدرب عليه.</p>
          <div className={cn('mt-2 space-y-1.5 rounded-3xl bg-paper p-4 shadow-card', young ? 'text-[1.7rem]' : 'text-2xl')}>
            {segs.map((i) => {
              const on = missed.includes(i)
              return (
                <button key={i} onClick={() => setMissed(on ? missed.filter((x) => x !== i) : [...missed, i])} aria-pressed={on} className={cn('block w-full rounded-2xl px-2 text-start transition', on && 'bg-[#fde3dc] ring-2 ring-coral')}>
                  <Words text={h.segments[i].text} className={cn('font-bold text-forest', h.segments[i].kind !== 'matn' && 'font-normal text-ink-soft')} />
                </button>
              )
            })}
          </div>

          <GuideSays mood={rating === 'all' ? 'cheer' : 'happy'} className="mt-3" size={76} say={[rating === 'all' ? GUIDE_SAY.reciteAll : feedback, improved && GUIDE.reciteImproved]}>
            {feedback}{improved ? ` ${GUIDE.reciteImproved}` : ''}
          </GuideSays>

          {/* who has assessed this recitation */}
          <Card className="mt-1">
            <p className="mb-2 font-display font-extrabold text-forest">من قيّم هذا التسميع؟</p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2"><UserCheck size={18} className="text-emerald" /><span className="flex-1 font-medium text-forest">تقييمك الذاتي</span><span className="rounded-full bg-mint px-2 py-0.5 text-xs font-bold text-emerald-deep">{missed.length ? `${ar(missed.length)} مقاطع للتدريب` : 'لا أخطاء محددة'}</span></li>
              <li>
                <button onClick={() => setExplain(!explain)} className="flex w-full items-center gap-2 text-start" aria-expanded={explain}>
                  <Bot size={18} className="text-ink-soft" /><span className="flex-1 font-medium text-ink-soft">التقدير الآلي المساعد</span><Tag kind="offline" /><ChevronDown size={16} className={cn('text-ink-soft transition', explain && 'rotate-180')} />
                </button>
                {explain && <p className="mt-2 rounded-2xl bg-forest/5 p-3 text-xs leading-relaxed text-ink-soft">لا يوجد محرك للتعرف على الكلام موصول بهذا النموذج، فلم يُحلَّل تسجيلك آليًا. حين يُربط محرك معتمد ومختبَر على أصوات الأطفال سيقترح: كلمات ناقصة أو زائدة، كلمات غير صحيحة، ترتيبًا مختلفًا، ومواضع تردد. وسيبقى تقديرًا مساعدًا، والقرار لوالديك أو معلمك.</p>}
              </li>
              <li className="flex items-center gap-2"><BadgeCheck size={18} className="text-sun-deep" /><span className="flex-1 font-medium text-forest">اعتماد الوالدين</span><span className="rounded-full bg-[#fdf0cc] px-2 py-0.5 text-xs font-bold text-[#8a6410]">بعد الإرسال</span></li>
              <li className="flex items-center gap-2"><GraduationCap size={18} className="text-ink-soft" /><span className="flex-1 font-medium text-ink-soft">اعتماد المعلم</span><Tag kind="offline">غير متاح في النموذج</Tag></li>
            </ul>
          </Card>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button tone="cream" icon={<RotateCcw size={18} />} onClick={retake}>أعد التسميع</Button>
            {missed.length > 0 ? (
              <Button tone="sun" icon={<Target size={18} />} onClick={() => { submitRecitation(h.number, { recordingId: take?.recordingId ?? null, hasAudio: !!take?.hasAudio, selfMissed: missed, selfRating: rating }); nav(`${R.step(h.number, 'memorize')}?focus=${missed[0]}`) }}>تمرين مركّز</Button>
            ) : <span />}
          </div>
          <Button block size="lg" className="mt-2" onClick={send}>أرسل لوالديّ</Button>
        </>
      )}
    </StepShell>
  )
}
