import { useCallback, useEffect, useRef, useState } from 'react'
import type { AudioTrack } from '@/domain/types'
import { stopSpeech } from '@/lib/speech'

export interface PlaybackSegment { /** index into hadith.segments, used to find this segment's timestamps */ id: number; text: string; words: number }
export interface PlaybackOptions {
  segments: PlaybackSegment[]
  track: AudioTrack
  speed: number
  /** how many times to play before moving on; Infinity = continuous */
  repeat: number
  /** 'all' repeats the whole passage; 'segment' repeats each segment */
  unit: 'all' | 'segment'
  /** leave a silent turn after each segment for the child to repeat it */
  listenRepeat: boolean
  pauseMs: number
}
export type Phase = 'idle' | 'speaking' | 'your-turn'

const MS_PER_WORD = 620
const TICK = 80

/**
 * Segment-synchronised playback.
 * With a verified recording (track.url + timestamps) it drives a real audio element.
 * Without one it runs the same state machine against a silent clock, so highlighting, repeats and
 * listen-and-repeat turns can be explored — the UI labels this as a silent preview, never as audio.
 */
export function usePlayback(o: PlaybackOptions) {
  const [broken, setBroken] = useState(false)
  const simulated = !o.track.url || broken
  const [playing, setPlaying] = useState(false)
  const [cur, setCur] = useState(0)
  const [word, setWord] = useState(-1)
  const [phase, setPhase] = useState<Phase>('idle')
  const [round, setRound] = useState(0)
  const st = useRef({ cur: 0, elapsed: 0, phase: 'idle' as Phase, round: 0 })
  const opts = useRef(o)
  opts.current = o
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (simulated || !o.track.url) return
    const el = new Audio(o.track.url)
    el.preload = 'auto'
    el.addEventListener('error', () => { audio.current = null; setBroken(true) })
    audio.current = el
    return () => { el.pause(); audio.current = null }
  }, [simulated, o.track.url])

  const span = (i: number) => {
    const seg = opts.current.segments[i]
    const t = audio.current ? opts.current.track.timestamps.find((x) => x.segment === seg?.id) : undefined
    // a segment with no place in the recording (a citation, say) is stepped through silently
    return t ? { start: t.startMs, dur: t.endMs - t.startMs, heard: true } : { start: 0, dur: (seg?.words ?? 1) * MS_PER_WORD, heard: false }
  }
  const enter = useCallback((i: number, ph: Phase) => {
    st.current.cur = i; st.current.elapsed = 0; st.current.phase = ph
    setCur(i); setPhase(ph); setWord(ph === 'speaking' ? 0 : -1)
    const a = audio.current
    if (a) {
      const sp = span(i)
      if (ph === 'speaking' && sp.heard) {
        // keep flowing when the next segment follows on naturally; seek only when it does not
        if (a.paused || Math.abs(a.currentTime * 1000 - sp.start) > 350) a.currentTime = sp.start / 1000
        a.playbackRate = opts.current.speed
        void a.play().catch(() => undefined)
      } else a.pause()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const stop = useCallback(() => { setPlaying(false); audio.current?.pause(); st.current.phase = 'idle'; setPhase('idle'); setWord(-1) }, [])

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      const s = st.current, op = opts.current
      const n = op.segments.length
      if (!n) return
      const { start, dur, heard } = span(s.cur)
      if (s.phase === 'speaking') {
        s.elapsed = heard && audio.current ? audio.current.currentTime * 1000 - start : s.elapsed + TICK * op.speed
        setWord(Math.max(0, Math.min(op.segments[s.cur].words - 1, Math.floor((s.elapsed / dur) * op.segments[s.cur].words))))
        if (s.elapsed < dur) return
        if (op.listenRepeat) return enter(s.cur, 'your-turn')
      } else if (s.phase === 'your-turn') {
        s.elapsed += TICK
        if (s.elapsed < dur / op.speed + op.pauseMs) return
      }
      // this segment's turn is over: repeat it, advance, loop, or finish
      if (op.unit === 'segment') {
        if (s.round + 1 < op.repeat) { s.round++; setRound(s.round); return enter(s.cur, 'speaking') }
        s.round = 0; setRound(0)
        if (s.cur + 1 < n) return enter(s.cur + 1, 'speaking')
        return stop()
      }
      if (s.cur + 1 < n) return enter(s.cur + 1, 'speaking')
      if (s.round + 1 < op.repeat) { s.round++; setRound(s.round); return enter(0, 'speaking') }
      s.round = 0; setRound(0); stop(); setCur(0); s.cur = 0
    }, TICK)
    return () => window.clearInterval(id)
  }, [playing, enter, stop])

  const play = useCallback(() => { stopSpeech(); setPlaying(true); enter(st.current.cur, 'speaking') }, [enter])
  // «اقرأ لي» started elsewhere on the screen: the recording gives way
  useEffect(() => { window.addEventListener('nj:speech', stop); return () => window.removeEventListener('nj:speech', stop) }, [stop])
  const toggle = useCallback(() => (playing ? stop() : play()), [playing, play, stop])
  const seek = useCallback((i: number) => {
    const n = opts.current.segments.length
    const j = Math.max(0, Math.min(n - 1, i))
    st.current.round = 0; setRound(0)
    if (playing) enter(j, 'speaking'); else { st.current.cur = j; setCur(j) }
  }, [playing, enter])

  useEffect(() => () => { audio.current?.pause() }, [])
  // a different passage resets the player
  useEffect(() => { stop(); st.current.cur = 0; st.current.round = 0; setCur(0); setRound(0) }, [o.segments.length, o.segments[0]?.text, stop])

  return { simulated, playing, cur, word, phase, round, play, stop, toggle, seek, next: () => seek(st.current.cur + 1), prev: () => seek(st.current.cur - 1) }
}
