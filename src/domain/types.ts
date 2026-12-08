/**
 * Domain model for طريق الأربعين النووية.
 * These types are the contract shared by the five engines (journey, lessons, games, review, family).
 */

// ───────────────────────── Verified hadith content (generated, never hand-typed)
export type PartKind = 'isnad' | 'matn' | 'takhrij' | 'athar'
export interface HadithPart { kind: PartKind; text: string; secondary?: boolean }
export interface HadithSegment { part: number; kind: PartKind; secondary: boolean; text: string; words: number }
export interface HadithSession { title: string | null; segments: number[] }
export interface HadithRecord {
  number: number
  parts: HadithPart[]
  segments: HadithSegment[]
  sessions: HadithSession[]
  mainWordCount: number
  books: string[]
  editorialRefs: string[]
  verification: { wordsMatchSource: boolean; crossCheckedSecondSource: boolean; scholarReviewed: boolean }
}

// ───────────────────────── Editorial / educational content
export type AgeBand = '6-8' | '9-11' | '12-14'
export type ThemeId = 'niyyah' | 'akhlaq' | 'sidq' | 'rahmah' | 'ibadah' | 'ihsan' | 'muamalah' | 'masuliyyah' | 'muraqabah' | 'dabt'
/** How far a piece of content has travelled through review. */
export type ContentStatus = 'verified-source' | 'demo-pending-review' | 'placeholder'
export type Difficulty = 'short' | 'medium' | 'long'

export interface HadithMeta {
  number: number
  id: string
  title: string
  narrator: string
  themes: ThemeId[]
  icon: string
  /** Shown to parents only: hadiths whose wording needs an adult or a specialist beside the child. */
  parentGuidance?: string
}

export interface VocabItem { word: string; meaning: string }
export interface QuizOption { text: string; correct?: boolean; feedback: string }
export interface QuizQuestion { id: string; prompt: string; options: QuizOption[]; ages?: AgeBand[] }
export type StoryArtKey = string
export interface StoryScene { art: StoryArtKey; text: string }
export interface StoryChoice { id: string; label: string; art: StoryArtKey; outcome: string; constructive: boolean }
export interface Story {
  title: string
  characters: string[]
  scenes: StoryScene[]
  decision: { prompt: string; choices: StoryChoice[] }
  meaning: string
  reflection: string
}
export interface SunnahChallenge { title: string; explanation: string; action: string; withParent: string; reflection: string }
export interface EducationalContent {
  hadith: number
  status: ContentStatus
  discover: { question: string; scenario: string; art: StoryArtKey; ask: string; answers: string[] }
  vocabulary: VocabItem[]
  explanation: Record<AgeBand, string[]>
  values: string[]
  objectives: string[]
  story: Story
  quiz: QuizQuestion[]
  scenarios: QuizQuestion[]
  challenge: SunnahChallenge
  discussion: string[]
  /** meaning ↔ everyday example pairs for خريطة المعاني */
  pairs: { meaning: string; example: string }[]
}

// ───────────────────────── Audio
export type AudioType = 'hadith' | 'memorization' | 'explanation' | 'story'
export interface AudioTrack {
  id: string
  type: AudioType
  hadith: number
  segment?: number
  url: string | null
  reader: string | null
  durationMs: number | null
  timestamps: { segment: number; startMs: number; endMs: number; words?: { startMs: number; endMs: number }[] }[]
  language: 'ar'
  verification: 'verified' | 'pending' | 'unavailable'
  license: string | null
  /** machine-generated speech, shown to families as such until a qualified reader replaces or approves it */
  synthetic?: boolean
}

// ───────────────────────── Family
export type AvatarId = 'fox' | 'owl' | 'cat' | 'rabbit' | 'bear' | 'gazelle' | 'turtle' | 'falcon'
export interface LearningPlan {
  dailyMinutes: number
  days: number[]
  pace: 'gentle' | 'steady' | 'fast'
  /** 'main' = نص الحديث فقط · 'full' = مع الراوي والتخريج */
  scope: 'main' | 'full'
  requirements: {
    journey: boolean
    memorization: boolean
    understanding: boolean
    application: boolean
    review: boolean
    parentVerification: boolean
  }
}
export interface ChildProfile {
  id: string
  name: string
  age: number
  avatar: AvatarId
  reading: 'pre' | 'beginner' | 'fluent'
  level: 'new' | 'some' | 'many'
  createdAt: number
  plan: LearningPlan
}

// ───────────────────────── Learning progress
export type StepId = 'discover' | 'listen' | 'memorize' | 'understand' | 'story' | 'play' | 'apply' | 'recite'
export type ReviewResult = 'easy' | 'good' | 'hard' | 'forgot'
export type RecallVerdict = 'accurate' | 'minor' | 'substantial' | 'incomplete'
export type UnderstandingVerdict = 'shown' | 'needs'

export interface RecitationAttempt {
  id: string
  at: number
  recordingId: string | null
  hasAudio: boolean
  /** segments the child marked as missed while checking against the text */
  selfMissed: number[]
  selfRating: 'all' | 'most' | 'some'
  status: 'pending' | 'approved' | 'practice'
  parentVerdict?: RecallVerdict
  parentNote?: string
  /** seeded demonstration attempt with no real audio behind it */
  demo?: boolean
}
export interface ReviewLog { at: number; result: ReviewResult; by: 'child' | 'parent' }
export interface HadithProgress {
  steps: Partial<Record<StepId, number>>
  /** highest memorization assistance level cleared, per segment (0–7) */
  segLevel: Record<number, number>
  segLapses: Record<number, number>
  memorization: 'none' | 'learning' | 'self' | 'parent'
  understanding: { attempts: number; best: number; passed: boolean; errors: string[] }
  application: { scenarioPassed: boolean; challengeDone: boolean; reflection?: string }
  retention: { intervalIndex: number; dueAt: number | null; reviews: ReviewLog[]; lapses: number }
  attempts: RecitationAttempt[]
  parent: { verified: boolean; at?: number; understanding?: UnderstandingVerdict; note?: string }
  favorite: boolean
  startedAt?: number
  completedAt?: number
}
export type ProgressMap = Record<number, HadithProgress>

export type HadithStatus = 'not-started' | 'learning' | 'memorizing' | 'memorized' | 'understood' | 'needs-review' | 'complete' | 'parent-verified'
export type DimLevel = 'none' | 'partial' | 'done' | 'verified' | 'due'

// ───────────────────────── Rewards and agreement
export type RewardState = 'locked' | 'near' | 'ready' | 'approved' | 'delivered'
export interface RewardMilestone {
  id: string
  title: string
  requiredCount: number
  specificHadiths: number[]
  requires: { memorized: boolean; understood: boolean; reviewed: boolean; parentVerified: boolean }
  needsApproval: boolean
  rewardName: string
  rewardDescription: string
  /** data URL, resized on upload; stays on this device */
  image: string | null
  message: string
  voiceMessageId: string | null
  celebration: 'stars' | 'confetti' | 'calm'
  isGrand: boolean
  /** latched the first time requirements are met — never cleared afterwards */
  earnedAt: number | null
  approvedAt: number | null
  deliveredAt: number | null
  celebratedAt: number | null
}
export interface Agreement {
  goals: string[]
  childPromise: string
  parentPromise: string
  parentMessage: string
  childSignedAt: number | null
  parentSignedAt: number | null
}

// ───────────────────────── Evidence log (drives insights, never invented)
export type ActivityType = 'step' | 'game' | 'review' | 'recite' | 'verify' | 'reward' | 'family' | 'test' | 'challenge'
export interface ActivityEvent { at: number; childId: string; type: ActivityType; hadith?: number; detail?: string; score?: number }

export interface RecordingMeta { id: string; childId: string | null; kind: 'recitation' | 'encouragement' | 'feedback'; hadith?: number; at: number; durationMs: number; mime: string }
export interface Encouragement { id: string; childId: string; text: string; voiceId: string | null; at: number; seenAt: number | null }

export interface Settings {
  textScale: number
  reduceMotion: boolean
  recordingConsent: boolean
  retention: 'keep' | 'delete-after-approval' | '30-days'
  /** «اقرأ لي»: device voice reads questions, stories and explanations. On unless a parent turns it off. */
  readAloud?: boolean
  /** lets the device's own voice read what has no recording yet (the guide's lines); off unless a parent turns it on */
  deviceVoice?: boolean
  /** demonstration clock: days added to "today" so spaced review can be explored */
  demoDayOffset: number
}
