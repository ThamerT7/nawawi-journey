import { useCallback, useEffect, useRef, useState } from 'react'

export type RecorderState = 'idle' | 'requesting' | 'recording' | 'stopped' | 'denied' | 'unsupported'
export interface Take { blob: Blob; durationMs: number; mime: string; url: string }

/** Real microphone recording through MediaRecorder, with honest fallbacks when it is unavailable. */
export function useRecorder() {
  const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined'
  const [state, setState] = useState<RecorderState>(supported ? 'idle' : 'unsupported')
  const [take, setTake] = useState<Take | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const rec = useRef<MediaRecorder | null>(null)
  const stream = useRef<MediaStream | null>(null)
  const startedAt = useRef(0)
  const timer = useRef<number | undefined>(undefined)

  const cleanup = useCallback(() => {
    window.clearInterval(timer.current)
    stream.current?.getTracks().forEach((t) => t.stop())
    stream.current = null
  }, [])
  useEffect(() => cleanup, [cleanup])

  const start = useCallback(async () => {
    if (!supported) return setState('unsupported')
    setState('requesting')
    setTake((t) => { if (t) URL.revokeObjectURL(t.url); return null })
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      return setState('denied')
    }
    const chunks: Blob[] = []
    const r = new MediaRecorder(stream.current)
    rec.current = r
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data) }
    r.onstop = () => {
      const blob = new Blob(chunks, { type: r.mimeType || 'audio/webm' })
      setTake({ blob, durationMs: Date.now() - startedAt.current, mime: blob.type, url: URL.createObjectURL(blob) })
      setState('stopped')
      cleanup()
    }
    startedAt.current = Date.now()
    setElapsed(0)
    timer.current = window.setInterval(() => setElapsed(Date.now() - startedAt.current), 200)
    r.start()
    setState('recording')
  }, [supported, cleanup])

  const stop = useCallback(() => { if (rec.current?.state === 'recording') rec.current.stop() }, [])
  const reset = useCallback(() => { setTake((t) => { if (t) URL.revokeObjectURL(t.url); return null }); setState(supported ? 'idle' : 'unsupported'); setElapsed(0) }, [supported])

  return { state, take, elapsed, start, stop, reset, supported }
}
