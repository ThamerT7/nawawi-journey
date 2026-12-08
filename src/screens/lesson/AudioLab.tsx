import { useEffect, useState } from 'react'
import { Download, Pause, Play, Repeat, SkipBack, SkipForward, Mic2 } from 'lucide-react'
import { audioTrack, type Hadith } from '@/content'
import type { AudioType } from '@/domain/types'
import { ar, cn } from '@/lib/util'
import { Words } from '@/ui/hadith'
import { Notice, Segmented, Stepper, Toggle } from '@/ui/kit'
import { usePlayback } from './usePlayback'

const REPEATS = [1, 3, 5, 10, Infinity]
const SPEEDS = [0.75, 1, 1.25]

/**
 * The hadith audio player: full or per-segment playback, sentence and word highlighting, speed,
 * repeats, continuous mode, and listen-and-repeat with an adjustable pause.
 */
export function AudioLab({ h, segments, type = 'hadith', large, defaultListenRepeat = false, compact, onPassed }: { h: Hadith; segments: number[]; type?: AudioType; large?: boolean; defaultListenRepeat?: boolean; compact?: boolean; onPassed?: () => void }) {
  const [speed, setSpeed] = useState(1)
  const [repeat, setRepeat] = useState(defaultListenRepeat ? 3 : 1)
  const [unit, setUnit] = useState<'all' | 'segment'>(defaultListenRepeat ? 'segment' : 'all')
  const [listenRepeat, setListenRepeat] = useState(defaultListenRepeat)
  const [pause, setPause] = useState(3)
  const [passed, setPassed] = useState(false)
  const segs = segments.map((i) => ({ ...h.segments[i], id: i }))
  const track = audioTrack(h.number, type)
  const pb = usePlayback({ segments: segs, track, speed, repeat, unit, listenRepeat, pauseMs: pause * 1000 })

  // one complete pass through the passage counts as "listened"
  const atEnd = pb.cur === segs.length - 1 && pb.phase !== 'idle' && pb.word >= segs[pb.cur].words - 1
  useEffect(() => { if (atEnd && !passed) { setPassed(true); onPassed?.() } }, [atEnd, passed, onPassed])

  return (
    <div>
      {!pb.simulated && track.synthetic && (
        <Notice kind="sim" title="قراءة بصوت اصطناعي" className="mb-3">
          هذا التسجيل مولَّد آليًا من النص المشكول، ولم يراجع نطقه مختص بعد. إن سمعت ما يخالف النص فالمرجع هو المكتوب. مواضع المقاطع تقريبية.
        </Notice>
      )}
      {pb.simulated && (
        <Notice kind="offline" title="لا يوجد تسجيل صوتي معتمد بعد" className="mb-3">
          ما تراه الآن معاينة صامتة لطريقة متابعة النص: الإضاءة تتحرك بتوقيت تقديري دون صوت. تلاوة نص الحديث تنتظر تسجيلًا بشريًا مرخّصًا لقارئ مؤهل.
        </Notice>
      )}
      <div className="rounded-3xl bg-paper p-4 shadow-card" aria-live="off">
        <div className={cn('space-y-1.5', large ? 'text-[1.7rem]' : 'text-2xl')}>
          {segs.map((s, i) => (
            <button key={i} onClick={() => pb.seek(i)} className={cn('block w-full rounded-2xl px-2 py-0.5 text-start transition-colors', i === pb.cur ? (pb.phase === 'your-turn' ? 'bg-lavender-soft' : 'bg-[#fdf0cc]') : 'opacity-70')} aria-current={i === pb.cur}>
              <Words text={s.text} highlight={i === pb.cur && pb.phase === 'speaking' ? pb.word : undefined} className={cn('font-bold text-forest', s.kind !== 'matn' && 'font-normal text-ink-soft')} />
            </button>
          ))}
        </div>
        <div className="mt-2 min-h-7 text-center text-sm font-bold" aria-live="polite">
          {pb.phase === 'your-turn' && <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender px-3 py-1 text-forest"><Mic2 size={14} />دورك الآن: ردّد المقطع</span>}
          {pb.phase === 'speaking' && repeat > 1 && <span className="text-ink-soft">التكرار {ar(pb.round + 1)}{Number.isFinite(repeat) ? ` من ${ar(repeat)}` : ' · مستمر'}</span>}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-center gap-5">
        <button onClick={pb.prev} aria-label="المقطع السابق" className="grid size-12 place-items-center rounded-full bg-paper text-forest shadow-card active:scale-95"><SkipForward size={22} /></button>
        <button onClick={pb.toggle} aria-label={pb.playing ? 'إيقاف مؤقت' : 'تشغيل'} className="edge grid size-20 place-items-center rounded-full bg-emerald text-white [--edge:#1f6a56]">
          {pb.playing ? <Pause size={34} fill="currentColor" /> : <Play size={34} fill="currentColor" className="-scale-x-100" />}
        </button>
        <button onClick={pb.next} aria-label="المقطع التالي" className="grid size-12 place-items-center rounded-full bg-paper text-forest shadow-card active:scale-95"><SkipBack size={22} /></button>
      </div>
      <p className="mt-2 text-center text-xs text-ink-soft">المقطع {ar(pb.cur + 1)} من {ar(segs.length)}</p>

      <div className={cn('mt-4 space-y-3 rounded-3xl bg-paper p-4 shadow-card', compact && 'p-3')}>
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-ink-soft">طريقة التشغيل</span>
          <Segmented value={unit} onChange={setUnit} options={[{ value: 'all', label: 'الحديث كاملًا' }, { value: 'segment', label: 'مقطعًا مقطعًا' }]} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-ink-soft">السرعة</span>
            <Segmented value={speed} onChange={setSpeed} options={SPEEDS.map((v) => ({ value: v, label: `${ar(v)}×` }))} />
          </div>
          <div>
            <span className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-ink-soft"><Repeat size={12} />التكرار</span>
            <div className="flex gap-1 rounded-2xl bg-forest/8 p-1" role="radiogroup" aria-label="عدد مرات التكرار">
              {REPEATS.map((r) => (
                <button key={String(r)} role="radio" aria-checked={repeat === r} aria-label={Number.isFinite(r) ? `${r} مرات` : 'تكرار مستمر'} onClick={() => setRepeat(r)} className={cn('min-h-10 flex-1 rounded-xl text-sm font-bold transition', repeat === r ? 'bg-paper text-forest shadow' : 'text-ink-soft')}>{Number.isFinite(r) ? ar(r) : '∞'}</button>
              ))}
            </div>
          </div>
        </div>
        <Toggle label="استمع وردّد" hint="يتوقف بعد كل مقطع لتردده بصوتك" checked={listenRepeat} onChange={setListenRepeat} />
        {listenRepeat && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold text-forest">مهلة إضافية للترديد</span>
            <Stepper value={pause} onChange={setPause} min={1} max={10} suffix="ث" />
          </div>
        )}
        {!compact && (
          track.url && !pb.simulated
            ? <a href={track.url} download={`hadith-${h.number}.mp3`} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-mint text-sm font-semibold text-forest"><Download size={16} />تنزيل التسجيل للاستماع دون اتصال</a>
            : <button disabled className="flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-forest/5 text-sm font-semibold text-ink-soft"><Download size={16} />التنزيل والاستماع في الخلفية: يتاحان مع التسجيل</button>
        )}
      </div>
    </div>
  )
}
