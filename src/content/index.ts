import generated from './generated/hadiths.json'
import audioData from './generated/audio.json'
import { MEANING_SETS, type MeaningQuestion } from './quiz/meanings'
import { HADITH_META } from './catalog'
import { DEMO_CONTENT } from './demo'
import type { AudioTrack, AudioType, ContentStatus, Difficulty, EducationalContent, HadithMeta, HadithRecord, HadithSegment, QuizQuestion } from '@/domain/types'

export * from './catalog'

const RECORDS = (generated as unknown as { hadiths: HadithRecord[] }).hadiths
export const CONTENT_META = (generated as unknown as { meta: { edition: string; sources: { id: string; url: string; role: string }[]; normalizations: string[]; scholarReviewStatus: string } }).meta

export interface Hadith extends HadithMeta, HadithRecord {
  difficulty: Difficulty
  minutes: number
  /** verified narrator line, hadith text, and source citation as separate strings */
  isnad: string
  matn: string
  takhrij: string
  education: EducationalContent | null
  educationStatus: ContentStatus
  /** questions the app can use to assess understanding and everyday application (demo content, pending review) */
  meaningQuiz: QuizQuestion[]
  applyQuiz: QuizQuestion[]
}

const difficultyOf = (words: number): Difficulty => (words <= 24 ? 'short' : words <= 70 ? 'medium' : 'long')

export const HADITHS: Hadith[] = RECORDS.map((r) => {
  const meta = HADITH_META.find((m) => m.number === r.number)!
  const main = r.parts.filter((p) => p.kind === 'matn' && !p.secondary)
  const education = DEMO_CONTENT[r.number] ?? null
  return {
    ...meta,
    ...r,
    difficulty: difficultyOf(r.mainWordCount),
    minutes: Math.max(6, Math.round(r.mainWordCount / 4 / 5) * 5 + 5),
    isnad: r.parts[0].text,
    matn: main.map((p) => p.text).join(' '),
    takhrij: r.parts.filter((p) => p.kind === 'takhrij').map((p) => p.text).join(' · '),
    education,
    educationStatus: education ? education.status : 'placeholder',
    meaningQuiz: education ? education.quiz : (MEANING_SETS[r.number] ?? []).filter((q: MeaningQuestion) => q.kind === 'meaning'),
    applyQuiz: education ? education.scenarios : (MEANING_SETS[r.number] ?? []).filter((q: MeaningQuestion) => q.kind === 'apply'),
  }
})

export const hadith = (n: number): Hadith => HADITHS[Math.min(42, Math.max(1, n)) - 1]
export const TOTAL = HADITHS.length

/** Segments a child memorizes under the family's chosen scope. Returns indexes into hadith.segments. */
export function scopeSegments(h: Hadith, scope: 'main' | 'full'): number[] {
  return h.segments.map((s, i) => (scope === 'full' || (s.kind === 'matn' && !s.secondary) ? i : -1)).filter((i) => i >= 0)
}
export const segmentsOf = (h: Hadith, idx: number[]): HadithSegment[] => idx.map((i) => h.segments[i])

/** Learning sessions under a scope. With 'full', the narrator opens the first session and extras close the last. */
export function sessionsOf(h: Hadith, scope: 'main' | 'full') {
  const sessions = h.sessions.map((s, i) => ({ title: s.title ?? (h.sessions.length > 1 ? `الجلسة ${i + 1}` : 'نص الحديث'), segments: [...s.segments] }))
  if (scope === 'full') {
    const main = new Set(h.sessions.flatMap((s) => s.segments))
    const before = h.segments.map((s, i) => i).filter((i) => !main.has(i) && i < h.sessions[0].segments[0])
    const after = h.segments.map((s, i) => i).filter((i) => !main.has(i) && i > h.sessions[0].segments[0])
    sessions[0].segments.unshift(...before)
    sessions[sessions.length - 1].segments.push(...after)
  }
  return sessions
}

export const DIFFICULTY_LABEL: Record<Difficulty, string> = { short: 'قصير', medium: 'متوسط', long: 'طويل' }
export const PART_LABEL = { isnad: 'الراوي', matn: 'نص الحديث', takhrij: 'التخريج', athar: 'قول الصحابي' } as const

interface AudioFile { voice: { name: string; provider: string; model: string; recordedAt: string; note: string } | null; tracks: Record<string, { file: string; durationMs: number; timestamps: AudioTrack['timestamps'] }> }
const AUDIO = audioData as unknown as AudioFile
export const AUDIO_VOICE = AUDIO.voice

/**
 * Audio registry.
 * «صوت الحديث» and «صوت التحفيظ» share one recording per hadith, cut by segment timestamps.
 * The recordings are synthetic speech and are reported as pending until a qualified reader approves
 * or replaces them. Explanation and story audio do not exist yet.
 */
export function audioTrack(h: number, type: AudioType): AudioTrack {
  const rec = type === 'hadith' || type === 'memorization' ? AUDIO.tracks[String(h)] : undefined
  if (rec && AUDIO.voice) {
    return { id: `nawawi-${h}-${type}`, type, hadith: h, url: `./${rec.file}`, reader: AUDIO.voice.name, durationMs: rec.durationMs, timestamps: rec.timestamps, language: 'ar', verification: 'pending', license: AUDIO.voice.provider, synthetic: true }
  }
  return { id: `nawawi-${h}-${type}`, type, hadith: h, url: null, reader: null, durationMs: null, timestamps: [], language: 'ar', verification: 'unavailable', license: null }
}
export const hasAudio = (h: number) => !!AUDIO.tracks[String(h)] && !!AUDIO.voice
/** Segments that can be heard: those with a timestamp in the recording, in reading order. */
export const audibleSegments = (h: number): number[] => (AUDIO.tracks[String(h)]?.timestamps ?? []).map((t) => t.segment)
