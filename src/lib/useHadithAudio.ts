import { useCallback, useEffect, useRef, useState } from 'react'
import { audioTrack } from '@/content'
import { stopSpeech } from '@/lib/speech'

/**
 * Plays a hadith recording, whole or one segment at a time.
 * Used wherever a child should hear a phrase: the memorization lab, the meanings contest, review.
 */
export function useHadithAudio(n: number) {
  const track = audioTrack(n, 'hadith')
  const el = useRef<HTMLAudioElement | null>(null)
  const stopAt = useRef<number | null>(null)
  const [playing, setPlaying] = useState<number | 'all' | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!track.url) return
    const a = new Audio()
    a.preload = 'none' // fetched on first play, so a list of 42 rows downloads nothing up front
    a.src = track.url
    const tick = () => { if (stopAt.current !== null && a.currentTime * 1000 >= stopAt.current) { a.pause(); stopAt.current = null; setPlaying(null) } }
    const ended = () => { stopAt.current = null; setPlaying(null) }
    const id = window.setInterval(tick, 40)
    a.addEventListener('ended', ended)
    a.addEventListener('error', () => setFailed(true))
    // «اقرأ لي» started: the recording gives way
    const quiet = () => { a.pause(); stopAt.current = null; setPlaying(null) }
    window.addEventListener('nj:speech', quiet)
    el.current = a
    return () => { window.clearInterval(id); window.removeEventListener('nj:speech', quiet); a.pause(); el.current = null }
  }, [track.url])

  const stop = useCallback(() => { el.current?.pause(); stopAt.current = null; setPlaying(null) }, [])
  /** Plays segment `segment` (index into hadith.segments), or the whole recording when omitted. */
  const play = useCallback((segment?: number, speed = 1) => {
    const a = el.current
    if (!a) return
    const t = segment === undefined ? null : track.timestamps.find((x) => x.segment === segment)
    if (segment !== undefined && !t) return
    stopSpeech()
    a.playbackRate = speed
    a.currentTime = t ? t.startMs / 1000 : 0
    stopAt.current = t ? t.endMs : null
    setPlaying(segment ?? 'all')
    void a.play().catch(() => setPlaying(null))
  }, [track.timestamps])

  const canPlay = (segment: number) => !!track.url && !failed && track.timestamps.some((x) => x.segment === segment)
  return { available: !!track.url && !failed, synthetic: !!track.synthetic, reader: track.reader, playing, play, stop, canPlay }
}
