import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, Eye, EyeOff, Lightbulb, RotateCcw, Sparkles, Volume2 } from 'lucide-react'
import { sessionsOf, type Hadith } from '@/content'
import type { ChildProfile } from '@/domain/types'
import { MEMORY_LEVELS } from '@/engines/progress'
import { useHadithProgress, useStore } from '@/store'
import { useHadithAudio } from '@/lib/useHadithAudio'
import { ar, cn, shuffle, stripPunct } from '@/lib/util'
import { Words } from '@/ui/hadith'
import { Button, Notice, Tag } from '@/ui/kit'
import { RecorderPanel } from '@/ui/recording'
import { AudioLab } from './AudioLab'

const CHEERS = ['أحسنت يا بطل!', 'ممتاز، واصل!', 'رائع، حفظك يقوى!', 'ما شاء الله!']

/**
 * «مختبر الحفظ» — chunked, cumulative memorization with seven levels of fading assistance.
 * Evidence (level reached and slips per segment) is written to the store as the child works.
 */
export function MemoryLab({ h, child, focus, onComplete }: { h: Hadith; child: ChildProfile; focus?: number; onComplete: () => void }) {
  const p = useHadithProgress(h.number)
  const setSegmentLevel = useStore((s) => s.setSegmentLevel)
  const logSegmentLapse = useStore((s) => s.logSegmentLapse)
  const sessions = useMemo(() => sessionsOf(h, child.plan.scope), [h, child.plan.scope])
  const levelOf = (si: number) => Math.min(...sessions[si].segments.map((i) => p.segLevel[i] ?? 0))
  const firstOpen = Math.max(0, sessions.findIndex((_, i) => levelOf(i) < 7))
  const focusSession = focus !== undefined ? sessions.findIndex((s) => s.segments.includes(focus)) : -1
  const [si, setSi] = useState(focusSession >= 0 ? focusSession : firstOpen)
  const [level, setLevel] = useState(focusSession >= 0 ? 3 : Math.min(7, levelOf(focusSession >= 0 ? focusSession : firstOpen) + 1))
  const [ptr, setPtr] = useState(focusSession >= 0 ? sessions[focusSession].segments.indexOf(focus!) : 0)
  const [cheer, setCheer] = useState('')
  const audio = useHadithAudio(h.number)
  const young = child.age <= 8
  const session = sessions[si]
  const segs = session.segments
  const big = young ? 'text-[1.9rem]' : 'text-[1.6rem]'
  const allDone = sessions.every((_, i) => levelOf(i) >= 6)

  const say = (t = CHEERS[(ptr + level + si) % CHEERS.length]) => { setCheer(t); window.setTimeout(() => setCheer(''), 1600) }
  const mark = (indices: number[], lv: number) => indices.forEach((i) => setSegmentLevel(h.number, i, lv))
  const goLevel = (lv: number) => { setLevel(Math.max(1, Math.min(7, lv))); setPtr(0) }
  const openSession = (i: number) => { setSi(i); setLevel(Math.min(7, Math.max(1, levelOf(i) + 1))); setPtr(0) }
  /** finish the current segment at this level and move on */
  const passSegment = () => {
    mark([segs[ptr]], level)
    say()
    if (ptr + 1 < segs.length) setPtr(ptr + 1); else goLevel(level + 1)
  }
  const slip = () => logSegmentLapse(h.number, segs[ptr])

  return (
    <div>
      {/* sessions of a long hadith */}
      {sessions.length > 1 && (
        <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 no-scrollbar" role="tablist" aria-label="جلسات الحفظ">
          {sessions.map((s, i) => {
            const lv = levelOf(i)
            return (
              <button key={i} role="tab" aria-selected={i === si} onClick={() => openSession(i)} className={cn('flex min-h-12 shrink-0 items-center gap-2 rounded-2xl border-2 px-3 text-start transition', i === si ? 'border-forest bg-forest text-cream' : 'border-cream-deep bg-paper text-forest')}>
                <span className={cn('grid size-7 place-items-center rounded-full text-xs font-extrabold', lv >= 6 ? 'bg-sun text-forest' : i === si ? 'bg-white/15' : 'bg-mint')}>{lv >= 6 ? <Check size={14} /> : ar(i + 1)}</span>
                <span><span className="block text-sm font-bold leading-tight">{s.title}</span><span className={cn('block text-[0.65rem]', i === si ? 'text-cream/70' : 'text-ink-soft')}>{ar(s.segments.length)} مقاطع</span></span>
              </button>
            )
          })}
        </div>
      )}
      {sessions.length > 1 && <p className="mb-3 text-xs leading-relaxed text-ink-soft">حديث طويل نحفظه على {ar(sessions.length)} جلسات. جلسة واحدة في اليوم تكفي، ثم نجمع الجلسات معًا.</p>}

      {/* the ladder of fading help */}
      <ol className="mb-3 flex items-center gap-1" aria-label="مستويات المساعدة">
        {MEMORY_LEVELS.map((name, i) => {
          const lv = i + 1
          const done = levelOf(si) >= lv
          return (
            <li key={lv} className="flex-1">
              <button onClick={() => goLevel(lv)} title={name} aria-label={`المستوى ${ar(lv)}: ${name}${done ? ' (تم)' : ''}`} aria-current={lv === level} className={cn('grid h-9 w-full place-items-center rounded-xl text-sm font-extrabold transition', lv === level ? 'bg-sun text-forest ring-2 ring-forest' : done ? 'bg-emerald text-white' : 'bg-forest/8 text-ink-soft')}>
                {done && lv !== level ? <Check size={14} /> : ar(lv)}
              </button>
            </li>
          )
        })}
      </ol>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-lg font-extrabold text-forest">{ar(level)}. {MEMORY_LEVELS[level - 1]}</h2>
        {level >= 3 && level <= 5 && <span className="rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-forest">المقطع {ar(ptr + 1)} من {ar(segs.length)}</span>}
      </div>
      {!h.education && <Tag kind="placeholder" className="mb-2">تقسيم المقاطع آلي ويحتاج مراجعة تربوية</Tag>}

      <AnimatePresence mode="wait">
        <motion.div key={`${si}-${level}-${level >= 3 && level <= 5 ? ptr : 0}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
          {level === 1 && (
            <div>
              <div className={cn('rounded-3xl bg-paper p-4 shadow-card', big)}>
                {segs.map((i) => <p key={i} className="mb-1"><Words text={h.segments[i].text} className={cn('font-bold text-forest', h.segments[i].kind !== 'matn' && 'font-normal text-ink-soft')} /></p>)}
              </div>
              <p className="mt-3 text-sm text-ink-soft">{young ? 'اطلب من أحد والديك أن يقرأ لك النص ببطء، وتابع بإصبعك.' : 'اقرأ النص بصوت مسموع مرتين، وانتبه لنهاية كل مقطع.'}</p>
              <Button block size="lg" className="mt-3" onClick={() => { mark(segs, 1); say('بداية جميلة!'); goLevel(2) }}>قرأته بتمعّن</Button>
            </div>
          )}

          {level === 2 && (
            <div>
              <AudioLab h={h} segments={segs} type="memorization" large={young} defaultListenRepeat compact />
              <Button block size="lg" className="mt-4" onClick={() => { mark(segs, 2); say(); goLevel(3) }}>ردّدت المقاطع</Button>
            </div>
          )}

          {(level === 3 || level === 5) && <SegmentRecall key={`${level}-${segs[ptr]}`} text={h.segments[segs[ptr]].text} firstWord={level === 5} big={big} onPass={passSegment} onSlip={slip} onListen={audio.canPlay(segs[ptr]) ? () => audio.play(segs[ptr]) : undefined} />}

          {level === 4 && <FillBlanks key={segs[ptr]} text={h.segments[segs[ptr]].text} pool={segs.filter((i) => i !== segs[ptr]).flatMap((i) => h.segments[i].text.split(' '))} big={big} dense={child.age >= 12} sparse={young} onPass={passSegment} onSlip={slip} />}

          {level === 6 && <MinimalHelp texts={segs.map((i) => h.segments[i].text)} big={big} onPass={() => { mark(segs, 6); say('اقتربت من الإتقان!'); goLevel(7) }} onRetry={() => goLevel(5)} />}

          {level === 7 && (
            <NoText
              h={h}
              // cumulative: everything memorized so far, up to and including this session
              indices={sessions.slice(0, si + 1).flatMap((s) => s.segments)}
              cumulative={si > 0}
              big={big}
              onSlip={(i) => logSegmentLapse(h.number, i)}
              onPass={() => { mark(sessions.slice(0, si + 1).flatMap((s) => s.segments), 7); say('أتقنت هذه الجلسة!') }}
            />
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-4 flex items-center justify-between text-sm">
        <button onClick={() => goLevel(level - 1)} disabled={level === 1} className="min-h-11 px-2 font-semibold text-ink-soft disabled:opacity-30">مستوى أسهل</button>
        <span className="h-6 font-display font-bold text-emerald-deep" aria-live="polite">{cheer}</span>
        <button onClick={() => goLevel(level + 1)} disabled={level === 7} className="min-h-11 px-2 font-semibold text-ink-soft disabled:opacity-30">أعرف هذا، تقدّم</button>
      </div>

      {levelOf(si) >= 6 && (
        <div className="mt-3 rounded-3xl bg-mint p-4">
          <p className="flex items-center gap-2 font-display text-lg font-extrabold text-forest"><Sparkles size={18} className="text-sun-deep" />{allDone ? 'أتممت حفظ المقاطع كلها' : `أتممت جلسة «${session.title}»`}</p>
          <p className="mt-1 text-sm text-ink-soft">{allDone ? 'الخطوة التالية تساعدك على فهم ما حفظت.' : 'الأفضل أن تكمل الجلسة التالية في يوم آخر ليثبت ما حفظت، ويمكنك المتابعة الآن إن أحببت.'}</p>
          <div className="mt-3 flex gap-2">
            {!allDone && si + 1 < sessions.length && <Button tone="cream" className="flex-1" onClick={() => openSession(si + 1)} icon={<ChevronLeft size={18} />}>الجلسة التالية</Button>}
            <Button className="flex-1" tone={allDone ? 'emerald' : 'sun'} onClick={onComplete}>{allDone ? 'أكمل الخطوة' : 'يكفي لليوم'}</Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Levels 3 and 5: look, hide, recall aloud, check. Level 5 shows only the first word as a cue. */
function SegmentRecall({ text, firstWord, big, onPass, onSlip, onListen }: { text: string; firstWord: boolean; big: string; onPass: () => void; onSlip: () => void; onListen?: () => void }) {
  const [stage, setStage] = useState<'look' | 'recall' | 'check'>(firstWord ? 'recall' : 'look')
  return (
    <div>
      <div className={cn('grid min-h-36 place-items-center rounded-3xl bg-paper p-5 text-center shadow-card', big)}>
        <Words text={text} className="font-bold text-forest" hidden={stage === 'recall' && !firstWord ? () => true : undefined} firstOnly={stage === 'recall' && firstWord} />
      </div>
      {onListen && stage !== 'recall' && <button onClick={onListen} className="mx-auto mt-3 flex min-h-11 items-center gap-2 rounded-full bg-lavender px-4 text-sm font-bold text-forest active:scale-95"><Volume2 size={17} />استمع للمقطع</button>}
      {stage === 'look' && (<><p className="mt-3 text-sm text-ink-soft">{onListen ? 'استمع للمقطع وردده ثلاث مرات، ثم أخفِه وقله من حفظك.' : 'اقرأ المقطع ثلاث مرات، ثم أخفِه وقله من حفظك.'}</p><Button block size="lg" className="mt-3" icon={<EyeOff size={20} />} onClick={() => setStage('recall')}>أخفِ المقطع</Button></>)}
      {stage === 'recall' && (<><p className="mt-3 text-sm text-ink-soft">{firstWord ? 'هذه الكلمة الأولى فقط. أكمل المقطع بصوتك.' : 'قل المقطع بصوتك دون أن تنظر.'}</p><Button block size="lg" tone="sun" className="mt-3" icon={<Eye size={20} />} onClick={() => setStage('check')}>أظهر المقطع لأتأكد</Button></>)}
      {stage === 'check' && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button tone="cream" icon={<RotateCcw size={18} />} onClick={() => { onSlip(); setStage(firstWord ? 'recall' : 'look') }}>أعيده مرة أخرى</Button>
          <Button icon={<Check size={18} />} onClick={onPass}>تذكرته</Button>
        </div>
      )}
    </div>
  )
}

/** Level 4: some words are missing; the child restores them, in order, from a word bank. */
function FillBlanks({ text, pool, big, dense, sparse, onPass, onSlip }: { text: string; pool: string[]; big: string; dense: boolean; sparse: boolean; onPass: () => void; onSlip: () => void }) {
  const words = text.split(' ')
  const blanks = useMemo(() => {
    const every = dense ? 2 : sparse ? 4 : 3
    const idx = words.map((_, i) => i).filter((i) => i > 0 && i % every === (words.length % every === 0 ? 1 : 0) % every && stripPunct(words[i]) !== 'ﷺ')
    return idx.length ? idx : [words.length - 1]
  }, [text, dense, sparse]) // eslint-disable-line react-hooks/exhaustive-deps
  const [filled, setFilled] = useState(0)
  const [wrong, setWrong] = useState<number | null>(null)
  const [slipped, setSlipped] = useState(false)
  // the bank holds the missing words plus a few other real words from the same passage
  const bank = useMemo(() => {
    const answers = blanks.map((i, k) => ({ k, w: stripPunct(words[i]) }))
    const taken = new Set(answers.map((a) => a.w))
    const extras = shuffle([...new Set(pool.map(stripPunct))].filter((w) => w.length > 2 && w !== 'ﷺ' && !taken.has(w)), text.length).slice(0, Math.max(1, 3 - answers.length))
    return shuffle([...answers, ...extras.map((w, j) => ({ k: 100 + j, w }))], text.length)
  }, [blanks, text]) // eslint-disable-line react-hooks/exhaustive-deps
  const done = filled >= blanks.length
  const choose = (k: number, w: string) => {
    if (w === stripPunct(words[blanks[filled]])) { setFilled(filled + 1); setWrong(null) } else { setWrong(k); if (!slipped) { setSlipped(true); onSlip() }; window.setTimeout(() => setWrong(null), 500) }
  }
  const used = new Set<number>()
  // a word used twice in a segment: mark whichever matching tile is still free
  for (let f = 0; f < filled; f++) { const target = stripPunct(words[blanks[f]]); const tile = bank.find((b) => b.w === target && !used.has(b.k)); if (tile) used.add(tile.k) }
  return (
    <div>
      <div className={cn('min-h-36 rounded-3xl bg-paper p-5 text-center shadow-card', big)}>
        <span className="hadith font-bold text-forest">
          {words.map((w, i) => {
            const b = blanks.indexOf(i)
            const hidden = b >= filled && b !== -1
            return <span key={i}><span className={cn('rounded-lg px-0.5', hidden && 'bg-forest/10 text-transparent', b === filled && 'bg-sun/50 ring-2 ring-sun-deep', b !== -1 && b < filled && 'text-emerald-deep')}>{w}</span>{' '}</span>
          })}
        </span>
      </div>
      {!done ? (
        <>
          <p className="mt-3 text-sm text-ink-soft">اختر الكلمة التي تكمل الفراغ المضيء.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {bank.map((b) => (
              <motion.button key={b.k} disabled={used.has(b.k)} animate={wrong === b.k ? { x: [0, -6, 6, -4, 0] } : {}} onClick={() => choose(b.k, b.w)} className={cn('hadith min-h-12 rounded-2xl border-2 border-cream-deep bg-paper px-4 text-xl font-bold text-forest shadow-card transition disabled:opacity-25', wrong === b.k && 'border-coral')}>{b.w}</motion.button>
            ))}
          </div>
          {wrong !== null && <p className="mt-2 text-center text-sm font-semibold text-coral-deep" aria-live="polite">ليست هذه، جرّب كلمة أخرى.</p>}
        </>
      ) : (
        <Button block size="lg" className="mt-3" icon={<Check size={20} />} onClick={onPass}>أكملت المقطع</Button>
      )}
    </div>
  )
}

/** Level 6: the whole session is hidden. Hints reveal one first word at a time. */
function MinimalHelp({ texts, big, onPass, onRetry }: { texts: string[]; big: string; onPass: () => void; onRetry: () => void }) {
  const [hints, setHints] = useState(1)
  const [shown, setShown] = useState(false)
  return (
    <div>
      <div className={cn('rounded-3xl bg-paper p-4 shadow-card', big)}>
        {texts.map((t, i) => <p key={i} className="mb-1"><Words text={t} className="font-bold text-forest" firstOnly={!shown && i < hints} hidden={!shown && i >= hints ? () => true : undefined} /></p>)}
      </div>
      {!shown ? (
        <>
          <p className="mt-3 text-sm text-ink-soft">سمّع الجلسة كلها. إن توقفت فاطلب تلميحًا بالكلمة الأولى من المقطع التالي.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button tone="cream" icon={<Lightbulb size={18} />} disabled={hints >= texts.length} onClick={() => setHints(hints + 1)}>تلميح ({ar(hints)}/{ar(texts.length)})</Button>
            <Button tone="sun" icon={<Eye size={18} />} onClick={() => setShown(true)}>أظهر النص</Button>
          </div>
        </>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button tone="cream" icon={<RotateCcw size={18} />} onClick={onRetry}>أحتاج تدريبًا أكثر</Button>
          <Button icon={<Check size={18} />} onClick={onPass}>سمّعتها</Button>
        </div>
      )}
    </div>
  )
}

/** Level 7: no text at all. Optional self-recording, then compare with the text and mark slips. */
function NoText({ h, indices, cumulative, big, onPass, onSlip }: { h: Hadith; indices: number[]; cumulative: boolean; big: string; onPass: () => void; onSlip: (segment: number) => void }) {
  const [shown, setShown] = useState(false)
  const [missed, setMissed] = useState<number[]>([])
  const [passed, setPassed] = useState(false)
  const [record, setRecord] = useState(false)
  if (passed) return <div className="grid place-items-center gap-2 rounded-3xl bg-paper p-6 text-center shadow-card"><Check size={36} className="rounded-full bg-emerald p-1.5 text-white" /><p className="font-display text-lg font-extrabold text-forest">سمّعتَ دون نص</p></div>
  return (
    <div>
      {!shown ? (
        <>
          <div className="grid min-h-40 place-items-center rounded-3xl border-2 border-dashed border-forest/20 bg-paper/60 p-5 text-center">
            <div>
              <p className="font-display text-xl font-extrabold text-forest">«{h.title}»</p>
              <p className="mt-1 text-sm text-ink-soft">{cumulative ? 'اجمع ما حفظته: سمّع من أول الحديث حتى نهاية هذه الجلسة.' : 'النص مخفي كله. سمّع من حفظك.'}</p>
            </div>
          </div>
          {record ? (
            <div className="mt-3 rounded-3xl bg-paper p-4 shadow-card">
              <RecorderPanel kind="recitation" hadith={h.number} saveLabel="استمعت لنفسي" onSaved={() => { setRecord(false); setShown(true) }} />
              <p className="mt-2 text-center text-xs text-ink-soft">تسجيل للتدريب: تسمع نفسك ثم تقارن بالنص.</p>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button tone="cream" onClick={() => setRecord(true)}>سجّل صوتي لأسمعه</Button>
              <Button tone="sun" icon={<Eye size={18} />} onClick={() => setShown(true)}>قارن مع النص</Button>
            </div>
          )}
        </>
      ) : (
        <>
          <Notice kind="offline" title="المقارنة مع النص" className="mb-3">التسجيل المرجعي للقارئ لم يتوفر بعد، فالمقارنة الآن مع النص المكتوب. اضغط على أي مقطع أخطأت فيه.</Notice>
          <div className={cn('space-y-1.5 rounded-3xl bg-paper p-4 shadow-card', big)}>
            {indices.map((i) => {
              const on = missed.includes(i)
              return (
                <button key={i} onClick={() => setMissed(on ? missed.filter((x) => x !== i) : [...missed, i])} aria-pressed={on} className={cn('block w-full rounded-2xl px-2 text-start transition', on ? 'bg-[#fde3dc] ring-2 ring-coral' : '')}>
                  <Words text={h.segments[i].text} className="font-bold text-forest" />
                </button>
              )
            })}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button tone="cream" icon={<RotateCcw size={18} />} onClick={() => { missed.forEach(onSlip); setMissed([]); setShown(false) }}>أعيد التسميع</Button>
            <Button icon={<Check size={18} />} disabled={missed.length > 0} onClick={() => { setPassed(true); onPass() }}>أتقنته</Button>
          </div>
          {missed.length > 0 && <p className="mt-2 text-center text-xs text-ink-soft">حدّدت {ar(missed.length)} مقاطع للتدريب. أعد التسميع بعد مراجعتها.</p>}
        </>
      )}
    </div>
  )
}
