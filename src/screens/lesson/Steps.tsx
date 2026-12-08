import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, ChevronRight, HandHeart, MessageCircleQuestion, Pause, RotateCcw, Users, Volume2 } from 'lucide-react'
import { audibleSegments, hasAudio, scopeSegments, type Hadith } from '@/content'
import type { ChildProfile } from '@/domain/types'
import { useHadithProgress, useStore } from '@/store'
import { R } from '@/routes'
import { ageBand, ar, cn, plainAr, stripPunct } from '@/lib/util'
import { GuideSays } from '@/art/Guide'
import { StoryArt } from '@/art/StoryArt'
import { HadithParts } from '@/ui/hadith'
import { Button, Card, Chip, Notice, SectionTitle, Sheet, Tag, TextArea } from '@/ui/kit'
import { StationChallenge } from '@/screens/games/StationChallenge'
import { AudioLab } from './AudioLab'
import { MemoryLab } from './MemoryLab'
import { ReadAloud, choicesText } from '@/ui/ReadAloud'
import { GUIDE, GUIDE_SAY, SAY } from '@/content/speech-static'
import { useHadithAudio } from '@/lib/useHadithAudio'
import { StepShell, useAdvance } from './shared'

interface StepProps { h: Hadith; child: ChildProfile }

// ───────────────────────── 1. أكتشف
export function DiscoverStep({ h, child }: StepProps) {
  const advance = useAdvance(h.number, 'discover')
  const [picked, setPicked] = useState<number | null>(null)
  const d = h.education?.discover
  return (
    <StepShell h={h} step="discover" footer={<Button block size="lg" onClick={advance} disabled={!!d && picked === null}>هيا نستمع للحديث</Button>}>
      {d ? (
        <>
          <Tag kind="demo" className="mb-2" />
          <StoryArt art={d.art} label={d.scenario} />
          <ReadAloud className="mt-3" text={[d.question, d.scenario, d.ask, choicesText(d.answers)]} />
          <h2 className="mt-3 font-display text-2xl font-extrabold leading-snug text-forest">{d.question}</h2>
          <p className={cn('mt-2 leading-relaxed text-ink', child.age <= 8 ? 'text-lg' : 'text-base')}>{d.scenario}</p>
          <SectionTitle hint="كل الإجابات مقبولة، فكّر فقط">{d.ask}</SectionTitle>
          <div className="space-y-2">
            {d.answers.map((a, i) => (
              <button key={a} onClick={() => setPicked(i)} aria-pressed={picked === i} className={cn('flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-4 text-start text-base font-semibold transition active:scale-[0.99]', picked === i ? 'border-emerald bg-mint text-forest' : 'border-cream-deep bg-paper text-ink')}>
                <span className={cn('grid size-7 shrink-0 place-items-center rounded-full border-2', picked === i ? 'border-emerald bg-emerald text-white' : 'border-forest/20')}>{picked === i && <Check size={14} />}</span>{a}
              </button>
            ))}
          </div>
          {picked !== null && <GuideSays mood="happy" className="mt-3" say={GUIDE_SAY.niceThinking}>تفكير جميل يا {child.name}! لنسمع الآن ماذا علّمنا رسول الله ﷺ.</GuideSays>}
        </>
      ) : (
        <>
          <GuideSays mood="think" say={[GUIDE_SAY.newStation, h.title, GUIDE_SAY.expect]}>محطة جديدة عنوانها «{h.title}». ماذا تتوقع أن نتعلم فيها؟</GuideSays>
          <Card className="mt-2">
            <div className="flex items-center justify-between gap-2"><p className="font-display text-lg font-extrabold text-forest">قبل أن نبدأ</p><ReadAloud variant="icon" text={SAY.beforeStart} /></div>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">قل لأحد والديك ما الذي يخطر ببالك حين تسمع هذا العنوان، ثم استمعا للحديث معًا.</p>
          </Card>
          <Notice kind="placeholder" title="سؤال الاكتشاف المصوَّر قيد الإعداد" className="mt-3">لكل حديث مشهد وسؤال يفتحان الباب. يُضافان هنا بعد إعدادهما ومراجعتهما.</Notice>
        </>
      )}
    </StepShell>
  )
}

// ───────────────────────── 2. أستمع
export function ListenStep({ h, child }: StepProps) {
  const advance = useAdvance(h.number, 'listen')
  const [passed, setPassed] = useState(false)
  // with a recording, listening follows what is recorded: the narrator line, then the hadith text
  const segs = useMemo(() => (hasAudio(h.number) && child.plan.scope === 'main' ? audibleSegments(h.number) : scopeSegments(h, child.plan.scope)), [h, child.plan.scope])
  const young = child.age <= 8
  return (
    <StepShell h={h} step="listen" footer={<Button block size="lg" tone={passed ? 'emerald' : 'sun'} onClick={advance}>{passed ? 'استمعت وتابعت' : hasAudio(h.number) ? 'استمعت للحديث' : young ? 'قرأه لي أحد والديّ' : 'قرأت الحديث وتابعته'}</Button>}>
      {young && !hasAudio(h.number) && <p className="mb-3 flex items-center gap-2 rounded-2xl bg-lavender-soft p-3 text-sm font-medium text-forest"><Users size={18} className="shrink-0" />اطلب من أحد والديك أن يقرأ الحديث بصوته وأنت تتابع الإضاءة.</p>}
      <AudioLab h={h} segments={segs} type="hadith" large={young} onPassed={() => setPassed(true)} />
    </StepShell>
  )
}

// ───────────────────────── 3. أحفظ
export function MemorizeStep({ h, child, focus }: StepProps & { focus?: number }) {
  const advance = useAdvance(h.number, 'memorize')
  return (
    <StepShell h={h} step="memorize">
      <MemoryLab h={h} child={child} focus={focus} onComplete={advance} />
    </StepShell>
  )
}

// ───────────────────────── 4. أفهم
export function UnderstandStep({ h, child }: StepProps) {
  const advance = useAdvance(h.number, 'understand')
  const e = h.education
  const band = ageBand(child.age)
  const [word, setWord] = useState<number | null>(null)
  const vocab = e?.vocabulary ?? []
  const audio = useHadithAudio(h.number)
  /** Finds the vocabulary entry for a tapped word: exact match after removing a leading و/ف/ب/ل and «ال». */
  const lookup = (w: string) => {
    const t = plainAr(stripPunct(w))
    const forms = new Set([t, t.replace(/^[وف]/, ''), t.replace(/^[وف]?[بلك]/, ''), t.replace(/^[وف]?(ال|لل)/, ''), t.replace(/^[وف]?[بك]ال/, '')])
    return vocab.findIndex((v) => plainAr(v.word).split(' ').some((part) => forms.has(part) || forms.has(part.replace(/^ال/, ''))))
  }
  return (
    <StepShell h={h} step="understand" footer={<Button block size="lg" onClick={advance}>{e ? 'فهمت المعنى' : 'ناقشته مع والديّ'}</Button>}>
      <div className="rounded-3xl bg-paper p-4 shadow-card">
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="text-[0.68rem] font-semibold text-ink-soft">نص الحديث{vocab.length > 0 && ' · اضغط الكلمات المضيئة'}</p>
          {audio.available && (
            <button onClick={() => (audio.playing !== null ? audio.stop() : audio.play())} className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-sun px-3 text-sm font-bold text-forest active:scale-95">
              {audio.playing !== null ? <Pause size={15} fill="currentColor" /> : <Volume2 size={17} />}{audio.playing !== null ? 'إيقاف' : 'استمع للحديث'}
            </button>
          )}
        </div>
        <p className="hadith text-2xl font-bold text-forest">
          {h.matn.split(' ').map((w, i) => {
            const v = lookup(w)
            return <span key={i}><span onClick={v >= 0 ? () => setWord(v) : undefined} className={cn(v >= 0 && 'cursor-pointer rounded-md bg-sun/45 px-0.5 underline decoration-sun-deep decoration-dotted underline-offset-8')}>{w}</span>{' '}</span>
          })}
        </p>
      </div>
      {e ? (
        <>
          <div className="mt-4 flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-extrabold text-forest">المعنى ببساطة</h2>
            <Tag kind="demo">شرح تجريبي</Tag>
          </div>
          <ReadAloud className="mt-2" label="اقرأ لي الشرح" text={e.explanation[band]} />
          <ol className="mt-3 space-y-2">
            {e.explanation[band].map((t, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex gap-3 rounded-3xl bg-paper p-4 shadow-card">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sun font-display font-extrabold text-forest">{ar(i + 1)}</span>
                <p className={cn('flex-1 leading-relaxed text-ink', child.age <= 8 ? 'text-lg' : 'text-base')}>{t}</p>
                <ReadAloud variant="icon" text={t} className="size-9" />
              </motion.li>
            ))}
          </ol>
          <SectionTitle hint="اضغط الكلمة لتعرف معناها">صندوق الكلمات</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {vocab.map((v, i) => <button key={v.word} onClick={() => setWord(i)} className="hadith min-h-12 rounded-2xl border-2 border-sun-deep/40 bg-[#fdf0cc] px-4 text-xl font-bold text-forest active:scale-95">{v.word}</button>)}
          </div>
          <SectionTitle>ما نتعلمه من الحديث</SectionTitle>
          <div className="flex flex-wrap gap-1.5">{e.values.map((v) => <Chip key={v}>{v}</Chip>)}</div>
          <ul className="mt-3 space-y-1.5">
            {e.objectives.map((o) => <li key={o} className="flex items-start gap-2 text-sm text-ink"><Check size={16} className="mt-0.5 shrink-0 text-emerald" />{o}</li>)}
          </ul>
          <ReadAloud className="mt-3" label="اقرأ لي ما نتعلمه" text={[SAY.learned, ...e.values, ...e.objectives]} />
          <p className="mt-4 text-xs leading-relaxed text-ink-soft">هذا شرح تعليمي مبسّط مكتوب للنموذج، ولا يُعتمد قبل مراجعة أهل الاختصاص.</p>
        </>
      ) : (
        <>
          <Notice kind="placeholder" title="شرح هذا الحديث قيد الإعداد والمراجعة العلمية" className="mt-3">لا نكتب شرحًا دينيًا دون مراجعة مختص. حتى يكتمل، اجلس مع أحد والديك أو معلمك ليشرح لك الحديث.</Notice>
          <GuideSays mood="think" className="mt-3">{GUIDE.tellParents}</GuideSays>
          <Card className="mt-1">
            <p className="flex items-center gap-2 font-display font-extrabold text-forest"><MessageCircleQuestion size={18} />أسئلة للحوار</p>
            <ul className="mt-2 space-y-1.5 text-sm text-ink">
              <li>ما الكلمة التي لم تفهمها في الحديث؟</li>
              <li>ماذا يطلب منا هذا الحديث أن نفعل؟</li>
              <li>أين نرى معنى هذا الحديث في بيتنا؟</li>
            </ul>
            <ReadAloud className="mt-3" label="اقرأ لي الأسئلة" text={[SAY.talk, SAY.talk1, SAY.talk2, SAY.talk3]} />
            <p className="mt-3 text-xs text-ink-soft">بعد الحوار يؤكد الوالدان فهمك من «رفيق الطريق»، فيُحتسب الفهم لهذه المحطة.</p>
          </Card>
        </>
      )}
      <Sheet open={word !== null} onClose={() => setWord(null)} title="معنى الكلمة">
        {word !== null && vocab[word] && (
          <div className="pb-3 text-center">
            <p className="hadith text-4xl font-bold text-forest">{vocab[word].word}</p>
            <p className="mt-2 text-lg leading-relaxed text-ink">{vocab[word].meaning}</p>
            <ReadAloud className="mx-auto mt-3" label="اقرأ لي المعنى" text={vocab[word].meaning} />
            <Tag kind="demo" className="mt-3">معنى تجريبي بانتظار المراجعة</Tag>
          </div>
        )}
      </Sheet>
    </StepShell>
  )
}

// ───────────────────────── 5. أعيش القصة
export function StoryStep({ h, child }: StepProps) {
  const advance = useAdvance(h.number, 'story')
  const s = h.education?.story
  const [i, setI] = useState(0)
  const [choice, setChoice] = useState<string | null>(null)
  const [tried, setTried] = useState<string[]>([])
  if (!s) {
    return (
      <StepShell h={h} step="story" footer={<Button block size="lg" onClick={advance}>تابع</Button>}>
        <StoryArt art="placeholder" />
        <Notice kind="placeholder" title="قصة هذه المحطة قيد الرسم والكتابة" className="mt-3">لكل حديث قصة خيالية مصوّرة من حياة الأطفال اليوم، تُضاف بعد مراجعة معناها التربوي.</Notice>
        <GuideSays mood="think" className="mt-3">{GUIDE.storyWait}</GuideSays>
      </StepShell>
    )
  }
  const stage = i < s.scenes.length ? 'scene' : choice === null ? 'decide' : 'outcome'
  const picked = s.decision.choices.find((c) => c.id === choice)
  const seenMeaning = tried.length > 0
  return (
    <StepShell
      h={h}
      step="story"
      footer={
        stage === 'scene' ? (
          <div className="flex gap-2">
            {i > 0 && <Button tone="cream" onClick={() => setI(i - 1)} icon={<ChevronRight size={18} />}>السابق</Button>}
            <Button className="flex-1" size="lg" onClick={() => setI(i + 1)}>{i + 1 < s.scenes.length ? 'التالي' : 'ماذا سيحدث؟'}<ChevronLeft size={18} /></Button>
          </div>
        ) : stage === 'outcome' ? (
          <div className="flex gap-2">
            {tried.length < s.decision.choices.length && <Button tone="cream" onClick={() => setChoice(null)} icon={<RotateCcw size={18} />}>جرّب اختيارًا آخر</Button>}
            <Button className="flex-1" size="lg" onClick={advance}>فهمت القصة</Button>
          </div>
        ) : undefined
      }
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-display text-xl font-extrabold text-forest">{s.title}</h2>
        <Tag kind="sim">قصة خيالية تعليمية</Tag>
      </div>
      <AnimatePresence mode="wait">
        {stage === 'scene' && (
          <motion.div key={`s${i}`} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.22 }}>
            <StoryArt art={s.scenes[i].art} label={s.scenes[i].text} className="shadow-card" />
            <p className={cn('mt-4 leading-relaxed text-ink', child.age <= 8 ? 'text-xl' : 'text-lg')}>{s.scenes[i].text}</p>
            <ReadAloud className="mt-3" label="اقرأ لي القصة" text={s.scenes[i].text} />
            <div className="mt-4 flex justify-center gap-1.5" aria-label={`المشهد ${i + 1} من ${s.scenes.length}`}>{s.scenes.map((_, k) => <span key={k} className={cn('h-2 rounded-full transition-all', k === i ? 'w-6 bg-forest' : 'w-2 bg-forest/20')} />)}</div>
          </motion.div>
        )}
        {stage === 'decide' && (
          <motion.div key="decide" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <StoryArt art={s.scenes[s.scenes.length - 1].art} className="opacity-90 shadow-card" />
            <h3 className="mt-4 font-display text-2xl font-extrabold text-forest">{s.decision.prompt}</h3>
            <p className="text-sm text-ink-soft">اختر ما تراه، ثم شاهد ما يحدث. تستطيع تجربة كل الاختيارات.</p>
            <ReadAloud className="mt-2" text={[s.decision.prompt, choicesText(s.decision.choices.map((c) => c.label))]} />
            <div className="mt-3 space-y-2">
              {s.decision.choices.map((c) => (
                <button key={c.id} onClick={() => { setChoice(c.id); setTried((t) => (t.includes(c.id) ? t : [...t, c.id])) }} className="flex min-h-16 w-full items-center gap-3 rounded-3xl border-2 border-cream-deep bg-paper px-4 py-2 text-start text-base font-semibold text-forest shadow-card transition active:scale-[0.99]">
                  <span className="flex-1">{c.label}</span>
                  {tried.includes(c.id) && <span className="rounded-full bg-mint px-2 py-0.5 text-[0.65rem] font-bold text-emerald-deep">جرّبته</span>}
                  <ChevronLeft size={18} className="text-ink-soft" />
                </button>
              ))}
            </div>
          </motion.div>
        )}
        {stage === 'outcome' && picked && (
          <motion.div key={`o${picked.id}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <StoryArt art={picked.art} label={picked.outcome} className="shadow-card" />
            <p className="mt-3 text-sm font-semibold text-ink-soft">اخترت: {picked.label}</p>
            <p className={cn('mt-1 leading-relaxed text-ink', child.age <= 8 ? 'text-xl' : 'text-lg')}>{picked.outcome}</p>
            <ReadAloud className="mt-3" text={[picked.outcome, seenMeaning && [SAY.storyMeaning, s.meaning, SAY.think, s.reflection]]} />
            {seenMeaning && (
              <div className="mt-4 rounded-3xl bg-forest p-4 text-cream">
                <p className="text-xs font-semibold text-sun">معنى الحديث في القصة</p>
                <p className="mt-1 leading-relaxed">{s.meaning}</p>
                <p className="mt-3 border-t border-white/15 pt-3 text-sm text-cream/85">فكّر: {s.reflection}</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <p className="mt-4 text-center text-[0.7rem] text-ink-soft">شخصيات القصة خيالية من حياة اليوم، وليست أحداثًا تاريخية.</p>
    </StepShell>
  )
}

// ───────────────────────── 6. ألعب وأختبر نفسي
export function PlayStep({ h }: StepProps) {
  const advance = useAdvance(h.number, 'play')
  return (
    <StepShell h={h} step="play">
      <StationChallenge hadith={h.number} onDone={advance} />
    </StepShell>
  )
}

// ───────────────────────── 7. أعمل بما تعلمت — سُنّتي اليوم
export function ApplyStep({ h, child }: StepProps) {
  const nav = useNavigate()
  const p = useHadithProgress(h.number)
  const completeChallenge = useStore((s) => s.completeChallenge)
  const completeStep = useStore((s) => s.completeStep)
  const c = h.education?.challenge
  const [note, setNote] = useState(p.application.reflection ?? '')
  const [withParent, setWithParent] = useState(false)
  const finish = () => { completeChallenge(h.number, note.trim() || undefined); completeStep(h.number, 'apply'); nav(R.step(h.number, 'recite')) }
  return (
    <StepShell h={h} step="apply" footer={<Button block size="lg" icon={<HandHeart size={20} />} onClick={finish}>{p.application.challengeDone ? 'حفظت تأملي' : 'سأعمل بها اليوم'}</Button>}>
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-extrabold text-forest">سُنّتي اليوم</h2>
        {c ? <Tag kind="demo">نشاط تجريبي</Tag> : <Tag kind="placeholder" />}
      </div>
      {c ? (
        <>
          <Card className="mt-3 bg-forest text-cream">
            <p className="font-display text-xl font-extrabold text-sun">{c.title}</p>
            <p className="mt-1 leading-relaxed text-cream/90">{c.explanation}</p>
          </Card>
          <Card className="mt-2">
            <p className="text-xs font-semibold text-ink-soft">ماذا أفعل؟</p>
            <p className={cn('mt-1 leading-relaxed text-ink', child.age <= 8 ? 'text-lg' : 'text-base')}>{c.action}</p>
          </Card>
          <ReadAloud className="mt-2" text={[c.title, c.explanation, SAY.whatToDo, c.action, SAY.withParent, c.withParent, c.reflection]} />
          <button onClick={() => setWithParent(!withParent)} aria-pressed={withParent} className={cn('mt-2 flex w-full items-center gap-3 rounded-3xl border-2 p-3 text-start transition', withParent ? 'border-lavender bg-lavender-soft' : 'border-cream-deep bg-paper')}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lavender text-forest"><Users size={18} /></span>
            <span className="flex-1"><span className="block text-xs font-semibold text-ink-soft">مع والديّ (اختياري)</span><span className="block text-sm font-medium text-forest">{c.withParent}</span></span>
            {withParent && <Check size={18} className="text-emerald" />}
          </button>
        </>
      ) : (
        <>
          <GuideSays mood="think" className="mt-2">{GUIDE.applyWait}</GuideSays>
          <Notice kind="placeholder" title="النشاط العملي لهذا الحديث قيد الإعداد">يُكتب نشاط كل حديث من معناه المعتمد بعد المراجعة. حتى ذلك الحين، اتفق مع والديك على عمل صغير يناسب معنى الحديث.</Notice>
        </>
      )}
      <SectionTitle hint="اختياري · يبقى بينك وبين أسرتك">{c?.reflection ?? 'ما الموقف الذي اخترته؟'}</SectionTitle>
      <TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="اكتب جملة قصيرة، أو احكها لوالديك…" />
      <p className="mt-3 text-xs leading-relaxed text-ink-soft">لا نطلب صورًا ولا إثباتًا، ولا نقيس ما في القلوب. المهم أن تحاول.</p>
      <details className="mt-3 rounded-2xl bg-paper p-3 text-sm text-ink-soft"><summary className="cursor-pointer font-semibold text-forest">نص الحديث للتذكير</summary><div className="mt-2"><HadithParts h={h} scope="main" size="sm" labels={false} /></div></details>
    </StepShell>
  )
}
