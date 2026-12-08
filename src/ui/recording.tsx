import { useEffect, useRef, useState } from 'react'
import { Mic, Pause, Play, RotateCcw, Square, Trash2 } from 'lucide-react'
import { useRecorder } from '@/lib/useRecorder'
import { loadBlob, saveBlob } from '@/lib/recordings'
import { useStore, nowOf } from '@/store'
import { ar, cn, uid } from '@/lib/util'
import type { RecordingMeta } from '@/domain/types'
import { Button, Notice } from './kit'

const mmss = (ms: number) => `${ar(Math.floor(ms / 60000))}:${ar(String(Math.floor((ms % 60000) / 1000)).padStart(2, '0'))}`

export interface SavedTake { recordingId: string | null; hasAudio: boolean; durationMs: number }

/**
 * Real microphone recording. When the microphone is unavailable or the family has switched
 * recording off, the child can still continue with an unrecorded recitation — and the UI says so.
 */
export function RecorderPanel({ kind, hadith, onSaved, saveLabel = 'اعتمد هذا التسجيل', allowSkip = true, tone = 'light' }: { kind: RecordingMeta['kind']; hadith?: number; onSaved: (take: SavedTake) => void; saveLabel?: string; allowSkip?: boolean; tone?: 'light' | 'dark' }) {
  const consent = useStore((s) => s.settings.recordingConsent)
  const childId = useStore((s) => s.activeChildId)
  const addRecording = useStore((s) => s.addRecording)
  const r = useRecorder()
  const dark = tone === 'dark'

  const save = async () => {
    if (!r.take) return
    const id = uid('rec')
    await saveBlob(id, r.take.blob)
    addRecording({ id, childId, kind, hadith, at: nowOf(useStore.getState()), durationMs: r.take.durationMs, mime: r.take.mime })
    onSaved({ recordingId: id, hasAudio: true, durationMs: r.take.durationMs })
    r.reset()
  }
  const skip = allowSkip && (
    <Button tone="cream" size="sm" onClick={() => onSaved({ recordingId: null, hasAudio: false, durationMs: 0 })}>متابعة دون تسجيل</Button>
  )

  if (!consent) return (<div className="space-y-3"><Notice kind="offline" title="التسجيل الصوتي متوقف">أوقف الوالدان التسجيل من إعدادات الخصوصية. يمكنك التسميع مباشرة أمام أحد والديك.</Notice>{skip}</div>)
  if (r.state === 'unsupported') return (<div className="space-y-3"><Notice kind="offline" title="هذا المتصفح لا يدعم التسجيل">يمكنك المتابعة دون تسجيل والتسميع أمام أحد والديك.</Notice>{skip}</div>)
  if (r.state === 'denied') return (<div className="space-y-3"><Notice kind="offline" title="لم نتمكن من الوصول إلى الميكروفون">اسمح باستخدام الميكروفون من إعدادات المتصفح ثم حاول مرة أخرى، أو تابع دون تسجيل.</Notice><div className="flex flex-wrap gap-2"><Button size="sm" tone="sun" onClick={r.start}>حاول مرة أخرى</Button>{skip}</div></div>)

  return (
    <div className="grid place-items-center gap-4 py-2">
      {r.state !== 'stopped' && (
        <>
          <div className="relative grid place-items-center">
            {r.state === 'recording' && <span className="absolute size-28 rounded-full bg-coral/40 animate-pulse-ring" />}
            <button
              onClick={r.state === 'recording' ? r.stop : r.start}
              aria-label={r.state === 'recording' ? 'إيقاف التسجيل' : 'ابدأ التسجيل'}
              className={cn('edge relative grid size-28 place-items-center rounded-full text-white', r.state === 'recording' ? 'bg-coral [--edge:#c7614d]' : 'bg-emerald [--edge:#1f6a56]')}
            >
              {r.state === 'recording' ? <Square size={36} fill="currentColor" /> : <Mic size={44} />}
            </button>
          </div>
          <p className={cn('font-display text-lg font-bold', dark ? 'text-cream' : 'text-forest')} aria-live="polite">
            {r.state === 'recording' ? `جارٍ التسجيل ${mmss(r.elapsed)}` : r.state === 'requesting' ? 'نطلب إذن الميكروفون…' : 'اضغط وابدأ التسميع'}
          </p>
          {r.state === 'idle' && skip}
        </>
      )}
      {r.state === 'stopped' && r.take && (
        <div className="w-full space-y-3">
          <AudioBar src={r.take.url} durationMs={r.take.durationMs} />
          <div className="flex gap-2">
            <Button tone="cream" onClick={r.start} icon={<RotateCcw size={18} />}>أعد التسجيل</Button>
            <Button className="flex-1" onClick={save}>{saveLabel}</Button>
          </div>
        </div>
      )}
    </div>
  )
}

/** Compact audio player with a scrub bar. */
export function AudioBar({ src, durationMs, className }: { src: string; durationMs?: number; className?: string }) {
  const el = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [t, setT] = useState(0)
  const [d, setD] = useState((durationMs ?? 0) / 1000)
  useEffect(() => { setPlaying(false); setT(0) }, [src])
  const toggle = () => { const a = el.current; if (!a) return; if (a.paused) void a.play(); else a.pause() }
  return (
    <div className={cn('flex items-center gap-3 rounded-2xl bg-mint p-2.5', className)}>
      <audio ref={el} src={src} preload="metadata" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setT(0) }} onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onLoadedMetadata={(e) => { const x = e.currentTarget.duration; if (Number.isFinite(x)) setD(x) }} />
      <button onClick={toggle} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'} className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald text-white active:scale-95">
        {playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="-scale-x-100" />}
      </button>
      <input type="range" min={0} max={d || 1} step={0.05} value={Math.min(t, d || 1)} onChange={(e) => { if (el.current) el.current.currentTime = Number(e.target.value) }} aria-label="موضع التشغيل" className="h-2 min-w-0 flex-1 accent-emerald" dir="ltr" />
      <span className="w-11 shrink-0 text-center text-xs font-semibold tabular-nums text-forest">{mmss((d - t) * 1000 > 0 ? (d - t) * 1000 : d * 1000)}</span>
    </div>
  )
}

/** Plays a stored recording by id. Seeded demonstration attempts have no audio behind them. */
export function RecordingPlayer({ id, demo, onDelete }: { id: string | null; demo?: boolean; onDelete?: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const meta = useStore((s) => s.recordings.find((r) => r.id === id))
  useEffect(() => {
    let live = true
    let made: string | null = null
    setUrl(null); setMissing(false)
    if (!id) return
    void loadBlob(id).then((b) => { if (!live) return; if (!b) return setMissing(true); made = URL.createObjectURL(b); setUrl(made) })
    return () => { live = false; if (made) URL.revokeObjectURL(made) }
  }, [id])
  if (!id) return <Notice kind={demo ? 'sim' : 'offline'} title={demo ? 'محاولة تجريبية بلا صوت' : 'تسميع دون تسجيل'}>{demo ? 'هذه محاولة مزروعة لعرض النموذج، ولا يوجد خلفها تسجيل حقيقي. سجّل محاولة من وضع الطفل لتسمعها هنا.' : 'اختار الطفل أن يسمّع دون تسجيل. استمع إليه مباشرة ثم اعتمد.'}</Notice>
  if (missing) return <Notice kind="offline" title="التسجيل غير موجود على هذا الجهاز">ربما حُذف من إعدادات الخصوصية.</Notice>
  if (!url) return <div className="h-16 animate-pulse rounded-2xl bg-mint" />
  return (
    <div className="flex items-center gap-2">
      <AudioBar src={url} durationMs={meta?.durationMs} className="flex-1" />
      {onDelete && <button onClick={onDelete} aria-label="حذف التسجيل" className="grid size-11 place-items-center rounded-full bg-[#fde3dc] text-coral-deep active:scale-95"><Trash2 size={18} /></button>}
    </div>
  )
}
