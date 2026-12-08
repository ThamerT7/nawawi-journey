import { useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Check, Pause, Play, RotateCcw, Volume2 } from 'lucide-react'
import { AUDIO_VOICE, HADITHS, audibleSegments, hasAudio, type Hadith } from '@/content'
import { useHadithAudio } from '@/lib/useHadithAudio'
import { ar, cn } from '@/lib/util'
import { Words } from '@/ui/hadith'
import { Chip, Notice } from '@/ui/kit'
import { PScreen, Panel } from './common'

type Verdict = 'ok' | 'redo'
/** A listener's notes on each recording. Kept on this device, separate from any child's progress. */
const useAudioReview = create<{ verdicts: Record<number, Verdict>; set: (n: number, v: Verdict | null) => void }>()(
  persist((set) => ({ verdicts: {}, set: (n, v) => set((s) => { const next = { ...s.verdicts }; if (v) next[n] = v; else delete next[n]; return { verdicts: next } }) }), { name: 'nawawi-journey:audio-review' }),
)

function Row({ h, open, onOpen }: { h: Hadith; open: boolean; onOpen: () => void }) {
  const audio = useHadithAudio(h.number)
  const verdict = useAudioReview((s) => s.verdicts[h.number])
  const setVerdict = useAudioReview((s) => s.set)
  const segs = audibleSegments(h.number)
  return (
    <li className="rounded-3xl bg-paper p-3 shadow-card">
      <div className="flex items-center gap-3">
        <button onClick={() => (audio.playing === 'all' ? audio.stop() : audio.play())} aria-label={audio.playing === 'all' ? 'إيقاف' : `استمع للحديث ${h.number}`} className="grid size-12 shrink-0 place-items-center rounded-full bg-forest text-sun active:scale-95">
          {audio.playing === 'all' ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="-scale-x-100" />}
        </button>
        <button onClick={onOpen} className="min-w-0 flex-1 text-start">
          <span className="block text-[0.68rem] font-semibold text-ink-soft">الحديث {ar(h.number)} · {ar(segs.length)} مقاطع</span>
          <span className="block truncate font-display font-extrabold text-forest">{h.title}</span>
        </button>
        <button onClick={() => setVerdict(h.number, verdict === 'ok' ? null : 'ok')} aria-pressed={verdict === 'ok'} aria-label="النطق سليم" className={cn('grid size-11 place-items-center rounded-full border-2 transition', verdict === 'ok' ? 'border-emerald bg-emerald text-white' : 'border-cream-deep text-ink-soft')}><Check size={18} /></button>
        <button onClick={() => setVerdict(h.number, verdict === 'redo' ? null : 'redo')} aria-pressed={verdict === 'redo'} aria-label="يحتاج إعادة تسجيل" className={cn('grid size-11 place-items-center rounded-full border-2 transition', verdict === 'redo' ? 'border-coral-deep bg-coral text-white' : 'border-cream-deep text-ink-soft')}><RotateCcw size={18} /></button>
      </div>
      {open && (
        <div className="mt-3 space-y-1 border-t border-cream-deep pt-3 text-xl">
          {segs.map((i) => (
            <button key={i} onClick={() => audio.play(i)} className={cn('flex w-full items-start gap-2 rounded-2xl px-2 py-1 text-start', audio.playing === i && 'bg-[#fdf0cc]')}>
              <Volume2 size={16} className="mt-3 shrink-0 text-emerald-deep" />
              <Words text={h.segments[i].text} className={cn('text-forest', h.segments[i].kind === 'matn' ? 'font-bold' : 'text-ink-soft')} />
            </button>
          ))}
          <p className="pt-1 text-xs text-ink-soft">اضغط أي مقطع لسماعه وحده ومقارنته بالتشكيل المكتوب.</p>
        </div>
      )}
    </li>
  )
}

/** Listening check for the synthetic recordings: play each one against its vocalized text. */
export function AudioReview() {
  const verdicts = useAudioReview((s) => s.verdicts)
  const [open, setOpen] = useState<number | null>(null)
  const [filter, setFilter] = useState<'all' | 'todo' | 'redo'>('all')
  const recorded = HADITHS.filter((h) => hasAudio(h.number))
  const ok = recorded.filter((h) => verdicts[h.number] === 'ok').length
  const redo = recorded.filter((h) => verdicts[h.number] === 'redo')
  const list = recorded.filter((h) => (filter === 'all' ? true : filter === 'redo' ? verdicts[h.number] === 'redo' : !verdicts[h.number]))
  return (
    <PScreen title="مراجعة التسجيلات" subtitle={`${ar(recorded.length)} تسجيلًا · راجعتَ ${ar(ok + redo.length)}`}>
      <Notice kind="sim" title="قراءة بصوت اصطناعي تحتاج أذنًا بشرية">
        سُجّلت الأحاديث من النص المشكول بصوت «{AUDIO_VOICE?.name ?? '—'}». ضبط النص لا يضمن وحده سلامة النطق، فاستمع لكل حديث وعلّم عليه. ما تعلّم عليه «يحتاج إعادة» يُعاد تسجيله.
      </Notice>
      <Panel className="mt-3">
        <div className="flex flex-wrap gap-1.5">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>الكل ({ar(recorded.length)})</Chip>
          <Chip active={filter === 'todo'} onClick={() => setFilter('todo')}>لم تُراجع ({ar(recorded.length - ok - redo.length)})</Chip>
          <Chip active={filter === 'redo'} onClick={() => setFilter('redo')}>تحتاج إعادة ({ar(redo.length)})</Chip>
        </div>
        {redo.length > 0 && <p className="mt-2 text-sm text-coral-deep">للإعادة: {redo.map((h) => `الحديث ${ar(h.number)}`).join('، ')}</p>}
      </Panel>
      <ul className="mt-3 space-y-2">
        {list.map((h) => <Row key={h.number} h={h} open={open === h.number} onOpen={() => setOpen(open === h.number ? null : h.number)} />)}
      </ul>
      {recorded.length === 0 && <p className="mt-6 text-center text-sm text-ink-soft">لا توجد تسجيلات بعد.</p>}
    </PScreen>
  )
}
