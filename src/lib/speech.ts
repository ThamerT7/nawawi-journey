import { useSyncExternalStore } from 'react'
import { HADITHS } from '@/content'
import { plainAr, stripPunct } from '@/lib/util'
import { lineId, speechParts } from '@/content/speech-static'
import manifest from '@/content/generated/speech.json'

/**
 * «اقرأ لي» — reads interface text aloud so a child who cannot read yet can still follow questions,
 * stories and explanations.
 *
 * A sentence that has a recording (made from fully vocalized text, see tools/speech-*.mjs) is played
 * from that recording. Anything else falls back to the device's own Arabic voice (Web Speech API),
 * labelled as machine speech. The hadith itself is never read by the device voice: it has its own
 * recording. When a sentence quotes words of a hadith between «…», the device is given the fully
 * vocalized wording from the content so it does not guess the vowels.
 */
const CLIPS = (manifest as { clips: Record<string, { file: string }> }).clips
export const SPEECH_VOICE = (manifest as { voice: { name: string; provider: string } | null }).voice
const clipOf = (part: string) => CLIPS[lineId(part)]
const flat = (parts: string[]) => parts.flatMap(speechParts).filter((p) => /[ء-ي]/.test(p))
/** True when every sentence of this text has a recording. */
export const isRecorded = (parts: string[]) => { const f = flat(parts); return f.length > 0 && f.every(clipOf) }
let player: HTMLAudioElement | null = null

const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null

let activeId: string | null = null
let token = 0
let voices: SpeechSynthesisVoice[] = []
/** Chrome may collect an utterance before it ends, which loses its end event; keep them referenced. */
let live: SpeechSynthesisUtterance[] = []
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }

const isArabic = (v: SpeechSynthesisVoice) => /^ar([-_]|$)/i.test(v.lang)
if (synth) {
  const load = () => { voices = synth.getVoices(); emit() }
  load()
  synth.addEventListener?.('voiceschanged', load)
}

function pickVoice() {
  const score = (v: SpeechSynthesisVoice) => (/[-_]sa$/i.test(v.lang) ? 4 : 0) + (/premium|enhanced|natural|neural/i.test(v.name) ? 3 : 0) + (v.localService ? 1 : 0)
  return voices.filter(isArabic).sort((a, b) => score(b) - score(a))[0]
}

export type SpeechSupport = 'ready' | 'no-arabic' | 'unsupported'
/** Some phones list no voices at all yet still speak Arabic, so an empty list counts as ready. */
const support = (): SpeechSupport => (!synth ? 'unsupported' : voices.length > 0 && !voices.some(isArabic) ? 'no-arabic' : 'ready')

// ───────────────────────── text preparation
let index: { v: string; b: string }[][] | null = null
const hadithWords = () => (index ??= HADITHS.map((h) => h.segments.flatMap((s) => s.text.split(/\s+/)).map((w) => ({ v: stripPunct(w), b: plainAr(stripPunct(w)) })).filter((w) => w.b)))

/** Replaces a quoted run of hadith words (two or more) with its vocalized form. */
function vocalizeQuotes(text: string) {
  return text.replace(/«([^»]+)»/g, (whole, inner: string) => {
    const q = inner.split(/\s+/).map((w) => plainAr(stripPunct(w))).filter(Boolean)
    if (q.length < 2) return whole
    for (const words of hadithWords()) {
      for (let i = 0; i + q.length <= words.length; i++) {
        if (q.every((b, k) => words[i + k].b === b)) return `«${words.slice(i, i + q.length).map((w) => w.v).join(' ')}»`
      }
    }
    return whole
  })
}

export const speechText = (text: string) =>
  vocalizeQuotes(text)
    .replace(/ﷺ/g, ' صلى الله عليه وسلم ')
    .replace(/ـ/g, '')
    .replace(/[«»"()[\]]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Short sentences: long single utterances are cut off by some browsers. */
const chunks = (text: string) => (text.match(/[^.!؟?\n]+[.!؟?\n]*/g) ?? []).map((s) => s.trim()).filter((s) => /[ء-ي0-9٠-٩]/.test(s))

// ───────────────────────── control
export function stopSpeech() {
  token++
  live = []
  player?.pause()
  synth?.cancel()
  if (activeId !== null) { activeId = null; emit() }
}

/** Plays the recordings of the given sentences one after another. */
function playClips(id: string, parts: string[]) {
  const my = ++token
  synth?.cancel()
  const a = (player ??= new Audio())
  let i = 0
  const done = () => { if (my === token) { activeId = null; emit() } }
  const next = () => {
    if (my !== token) return
    if (i >= parts.length) return done()
    a.src = `./audio/say/${clipOf(parts[i++]).file}`
    void a.play().catch(done)
  }
  a.onended = () => window.setTimeout(next, 280)
  a.onerror = done
  activeId = id
  emit()
  window.dispatchEvent(new Event('nj:speech'))
  next()
}

/** Reads the sentences aloud: from their recordings when all exist, otherwise with the device voice. */
export function speak(id: string, sentences: string[]) {
  if (isRecorded(sentences)) return playClips(id, flat(sentences))
  if (!synth) return
  const my = ++token
  player?.pause()
  synth.cancel()
  const text = sentences.map((t) => (/[.!؟?:]\s*$/.test(t) ? t : `${t}.`)).join(' ')
  const parts = chunks(speechText(text))
  if (!parts.length) { activeId = null; emit(); return }
  const voice = pickVoice()
  const done = () => { if (my === token) { live = []; activeId = null; emit() } }
  live = parts.map((p, i) => {
    const u = new SpeechSynthesisUtterance(p)
    if (voice) u.voice = voice
    u.lang = voice?.lang.replace('_', '-') ?? 'ar-SA'
    u.rate = 0.88
    u.onend = () => { if (i === parts.length - 1) done() }
    u.onerror = done
    return u
  })
  activeId = id
  emit()
  // a recording that is playing gives way to the reader
  window.dispatchEvent(new Event('nj:speech'))
  live.forEach((u) => synth.speak(u))
}

export const speakingId = () => activeId
export const useSpeakingId = () => useSyncExternalStore(subscribe, speakingId)
export const useSpeechSupport = () => useSyncExternalStore(subscribe, support)
