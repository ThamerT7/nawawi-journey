import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  ActivityEvent, ActivityType, Agreement, ChildProfile, Encouragement, HadithProgress, ProgressMap, RecallVerdict, RecitationAttempt,
  RecordingMeta, ReviewResult, RewardMilestone, Settings, StepId, UnderstandingVerdict,
} from '@/domain/types'
import { hadith, HADITHS } from '@/content'
import { emptyProgress, isComplete, isMemorized } from '@/engines/progress'
import { milestoneProgress } from '@/engines/rewards'
import { firstSchedule, schedule } from '@/engines/srs'
import { DAY, uid } from '@/lib/util'
import { deleteBlob } from '@/lib/recordings'
import { buildSeed, defaultPlan, emptyAgreement } from './seed'

export interface AppState {
  parent: { name: string; pin: string; welcomed: boolean }
  /** parent area stays unlocked only for the current page session */
  parentUnlockedUntil: number
  settings: Settings
  children: ChildProfile[]
  activeChildId: string | null
  progress: Record<string, ProgressMap>
  milestones: Record<string, RewardMilestone[]>
  agreements: Record<string, Agreement>
  recordings: RecordingMeta[]
  encouragements: Encouragement[]
  activity: ActivityEvent[]

  // ── family
  addChild: (input: Pick<ChildProfile, 'name' | 'age' | 'avatar' | 'reading' | 'level'> & { plan?: Partial<ChildProfile['plan']>; memorized?: number[]; milestones?: RewardMilestone[]; agreement?: Partial<Agreement> }) => string
  updateChild: (id: string, patch: Partial<Omit<ChildProfile, 'id' | 'plan'>> & { plan?: Partial<ChildProfile['plan']> }) => void
  removeChild: (id: string) => void
  setActiveChild: (id: string) => void
  setParent: (patch: Partial<AppState['parent']>) => void
  unlockParent: (pin: string) => boolean
  lockParent: () => void
  updateSettings: (patch: Partial<Settings>) => void

  // ── learning (all act on the active child)
  completeStep: (n: number, step: StepId) => void
  setSegmentLevel: (n: number, segment: number, level: number) => void
  logSegmentLapse: (n: number, segment: number) => void
  recordQuiz: (n: number, dimension: 'understanding' | 'application', correct: number, total: number, errors?: string[]) => void
  completeChallenge: (n: number, reflection?: string) => void
  submitRecitation: (n: number, input: Pick<RecitationAttempt, 'recordingId' | 'hasAudio' | 'selfMissed' | 'selfRating'>) => string
  toggleFavorite: (n: number) => void
  logReview: (n: number, result: ReviewResult, by?: 'child' | 'parent') => void
  logActivity: (type: ActivityType, hadithN?: number, detail?: string, score?: number) => void
  /** Parent decision on a recitation attempt or a live test. */
  parentVerdict: (n: number, attemptId: string | null, verdict: { recall?: RecallVerdict; understanding?: UnderstandingVerdict; note?: string }) => void

  // ── rewards and agreement
  upsertMilestone: (m: RewardMilestone) => void
  deleteMilestone: (id: string) => void
  approveMilestone: (id: string) => void
  deliverMilestone: (id: string) => void
  markCelebrated: (id: string) => void
  saveAgreement: (patch: Partial<Agreement>) => void
  signAgreement: (who: 'child' | 'parent') => void

  // ── recordings and encouragement
  addRecording: (meta: RecordingMeta) => void
  deleteRecording: (id: string) => void
  deleteAllRecordings: () => void
  addEncouragement: (text: string, voiceId?: string | null) => void
  markEncouragementSeen: (id: string) => void

  // ── demonstration tools
  advanceDemoDays: (days: number) => void
  resetDemo: () => void
}

export const nowOf = (s: Pick<AppState, 'settings'>) => Date.now() + s.settings.demoDayOffset * DAY

const defaultSettings: Settings = { textScale: 1, reduceMotion: false, recordingConsent: true, retention: 'keep', readAloud: true, demoDayOffset: 0 }

function initial() {
  const seed = buildSeed(Date.now())
  return {
    parent: { name: 'أم جود', pin: '1234', welcomed: false },
    parentUnlockedUntil: 0,
    settings: defaultSettings,
    children: seed.children,
    activeChildId: seed.children[0].id,
    progress: seed.progress,
    milestones: seed.milestones,
    agreements: seed.agreements,
    recordings: [] as RecordingMeta[],
    encouragements: [] as Encouragement[],
    activity: seed.activity,
  }
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => {
      /** Applies a change to one hadith of the active child, then settles completion and rewards. */
      const mutate = (n: number, fn: (p: HadithProgress, now: number, child: ChildProfile) => HadithProgress | void, log?: { type: ActivityType; detail?: string; score?: number }) => {
        const s = get()
        const child = s.children.find((c) => c.id === s.activeChildId)
        if (!child) return
        const now = nowOf(s)
        const map = s.progress[child.id] ?? {}
        const current = structuredClone(map[n] ?? emptyProgress())
        if (!current.startedAt) current.startedAt = now
        const next = fn(current, now, child) ?? current
        if (!next.completedAt && isComplete(next, child.plan, hadith(n))) next.completedAt = now
        const nextMap = { ...map, [n]: next }
        set({
          progress: { ...s.progress, [child.id]: nextMap },
          milestones: { ...s.milestones, [child.id]: latch(s.milestones[child.id] ?? [], nextMap, now) },
          activity: log ? [...s.activity, { at: now, childId: child.id, type: log.type, hadith: n, detail: log.detail, score: log.score }] : s.activity,
        })
      }
      /** Latches earnedAt the first time a milestone's requirements are met. Never un-earns. */
      const latch = (list: RewardMilestone[], map: ProgressMap, now: number) =>
        list.map((m) => (m.earnedAt === null && milestoneProgress(m, map).eligible ? { ...m, earnedAt: now, approvedAt: m.needsApproval ? null : now } : m))
      const editMilestones = (fn: (list: RewardMilestone[]) => RewardMilestone[]) => {
        const s = get()
        const id = s.activeChildId
        if (!id) return
        set({ milestones: { ...s.milestones, [id]: latch(fn(s.milestones[id] ?? []), s.progress[id] ?? {}, nowOf(s)) } })
      }

      return {
        ...initial(),

        addChild: (input) => {
          const s = get()
          const now = nowOf(s)
          const id = uid('child')
          const child: ChildProfile = { id, name: input.name.trim() || 'بطل الطريق', age: input.age, avatar: input.avatar, reading: input.reading, level: input.level, createdAt: now, plan: { ...defaultPlan(input.age), ...input.plan, requirements: { ...defaultPlan(input.age).requirements, ...input.plan?.requirements } } }
          // Hadiths the parent says are already memorized start as memorized and due for a first review.
          const map: ProgressMap = {}
          for (const n of input.memorized ?? []) map[n] = { ...emptyProgress(), memorization: 'self', startedAt: now, retention: { ...firstSchedule(now), dueAt: now } }
          set({
            children: [...s.children, child],
            activeChildId: id,
            progress: { ...s.progress, [id]: map },
            milestones: { ...s.milestones, [id]: latch(input.milestones ?? [], map, now) },
            agreements: { ...s.agreements, [id]: { ...emptyAgreement(), ...input.agreement } },
          })
          return id
        },
        updateChild: (id, patch) => set((s) => ({ children: s.children.map((c) => (c.id === id ? { ...c, ...patch, plan: { ...c.plan, ...patch.plan, requirements: { ...c.plan.requirements, ...patch.plan?.requirements } } } : c)) })),
        removeChild: (id) => set((s) => {
          const children = s.children.filter((c) => c.id !== id)
          const { [id]: _p, ...progress } = s.progress
          const { [id]: _m, ...milestones } = s.milestones
          const { [id]: _a, ...agreements } = s.agreements
          s.recordings.filter((r) => r.childId === id).forEach((r) => void deleteBlob(r.id))
          return { children, progress, milestones, agreements, recordings: s.recordings.filter((r) => r.childId !== id), activeChildId: s.activeChildId === id ? (children[0]?.id ?? null) : s.activeChildId }
        }),
        setActiveChild: (id) => set({ activeChildId: id }),
        setParent: (patch) => set((s) => ({ parent: { ...s.parent, ...patch } })),
        unlockParent: (pin) => {
          const ok = pin === get().parent.pin
          if (ok) set({ parentUnlockedUntil: Date.now() + 20 * 60_000 })
          return ok
        },
        lockParent: () => set({ parentUnlockedUntil: 0 }),
        updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

        completeStep: (n, step) => mutate(n, (p, now) => { if (!p.steps[step]) p.steps[step] = now; if (step === 'memorize' && p.memorization === 'none') p.memorization = 'learning' }, { type: 'step', detail: step }),
        setSegmentLevel: (n, segment, level) => mutate(n, (p) => { p.segLevel[segment] = Math.max(p.segLevel[segment] ?? 0, level); if (p.memorization === 'none') p.memorization = 'learning' }),
        logSegmentLapse: (n, segment) => mutate(n, (p) => { p.segLapses[segment] = (p.segLapses[segment] ?? 0) + 1 }),
        recordQuiz: (n, dimension, correct, total, errors = []) => mutate(n, (p) => {
          const score = total ? correct / total : 0
          if (dimension === 'understanding') {
            p.understanding = { attempts: p.understanding.attempts + 1, best: Math.max(p.understanding.best, score), passed: p.understanding.passed || score >= 0.67, errors: [...new Set([...p.understanding.errors, ...errors])].slice(-12) }
          } else if (score >= 0.5) p.application.scenarioPassed = true
        }, { type: 'game', detail: dimension, score: total ? correct / total : 0 }),
        completeChallenge: (n, reflection) => mutate(n, (p) => { p.application.challengeDone = true; if (reflection) p.application.reflection = reflection }, { type: 'challenge' }),
        submitRecitation: (n, input) => {
          const id = uid('att')
          mutate(n, (p, now, child) => {
            const wasMemorized = isMemorized(p)
            p.attempts.push({ id, at: now, ...input, status: 'pending' })
            if (!p.steps.recite) p.steps.recite = now
            for (const seg of input.selfMissed) p.segLapses[seg] = (p.segLapses[seg] ?? 0) + 1
            if (input.selfRating !== 'some' && p.memorization !== 'parent') p.memorization = 'self'
            else if (p.memorization === 'none') p.memorization = 'learning'
            if (!wasMemorized && isMemorized(p)) p.retention = firstSchedule(now)
            void child
          }, { type: 'recite', detail: input.selfRating })
          return id
        },
        toggleFavorite: (n) => mutate(n, (p) => { p.favorite = !p.favorite }),
        logReview: (n, result, by = 'child') => mutate(n, (p, now) => { p.retention = schedule(p.retention, result, by, now) }, { type: 'review', detail: result }),
        logActivity: (type, hadithN, detail, score) => set((s) => (s.activeChildId ? { activity: [...s.activity, { at: nowOf(s), childId: s.activeChildId, type, hadith: hadithN, detail, score }] } : {})),
        parentVerdict: (n, attemptId, verdict) => mutate(n, (p, now) => {
          const wasMemorized = isMemorized(p)
          if (verdict.recall) {
            const good = verdict.recall === 'accurate' || verdict.recall === 'minor'
            const att = attemptId ? p.attempts.find((a) => a.id === attemptId) : undefined
            if (att) { att.status = good ? 'approved' : 'practice'; att.parentVerdict = verdict.recall; att.parentNote = verdict.note }
            if (good) {
              p.memorization = 'parent'
              p.parent.verified = true
              p.parent.at = now
              if (!p.steps.recite) p.steps.recite = now
              // a later parent check of something already memorized also counts as a review
              p.retention = wasMemorized && !att ? schedule(p.retention, verdict.recall === 'accurate' ? 'easy' : 'good', 'parent', now) : p.retention.dueAt ? p.retention : firstSchedule(now)
            } else {
              // More practice recommended. Earned rewards stay earned; only the next review comes sooner.
              if (p.memorization === 'self') p.memorization = 'learning'
              if (wasMemorized && !att) p.retention = schedule(p.retention, verdict.recall === 'substantial' ? 'hard' : 'forgot', 'parent', now)
            }
          }
          if (verdict.understanding) p.parent.understanding = verdict.understanding
          if (verdict.note) p.parent.note = verdict.note
        }, { type: attemptId ? 'verify' : 'test', detail: verdict.recall ?? verdict.understanding }),

        upsertMilestone: (m) => editMilestones((list) => (list.some((x) => x.id === m.id) ? list.map((x) => (x.id === m.id ? m : x)) : [...list, m])),
        deleteMilestone: (id) => editMilestones((list) => list.filter((m) => m.id !== id)),
        approveMilestone: (id) => { editMilestones((list) => list.map((m) => (m.id === id && m.earnedAt ? { ...m, approvedAt: m.approvedAt ?? nowOf(get()) } : m))); get().logActivity('reward', undefined, 'approved') },
        deliverMilestone: (id) => { editMilestones((list) => list.map((m) => (m.id === id && m.earnedAt ? { ...m, approvedAt: m.approvedAt ?? nowOf(get()), deliveredAt: nowOf(get()) } : m))); get().logActivity('reward', undefined, 'delivered') },
        markCelebrated: (id) => editMilestones((list) => list.map((m) => (m.id === id ? { ...m, celebratedAt: m.celebratedAt ?? nowOf(get()) } : m))),
        saveAgreement: (patch) => set((s) => (s.activeChildId ? { agreements: { ...s.agreements, [s.activeChildId]: { ...(s.agreements[s.activeChildId] ?? emptyAgreement()), ...patch } } } : {})),
        signAgreement: (who) => set((s) => {
          if (!s.activeChildId) return {}
          const a = s.agreements[s.activeChildId] ?? emptyAgreement()
          return { agreements: { ...s.agreements, [s.activeChildId]: { ...a, [who === 'child' ? 'childSignedAt' : 'parentSignedAt']: nowOf(s) } } }
        }),

        addRecording: (meta) => set((s) => ({ recordings: [...s.recordings, meta] })),
        deleteRecording: (id) => { void deleteBlob(id); set((s) => ({ recordings: s.recordings.filter((r) => r.id !== id) })) },
        deleteAllRecordings: () => { get().recordings.forEach((r) => void deleteBlob(r.id)); set({ recordings: [] }) },
        addEncouragement: (text, voiceId = null) => set((s) => (s.activeChildId ? { encouragements: [...s.encouragements, { id: uid('enc'), childId: s.activeChildId, text, voiceId, at: nowOf(s), seenAt: null }], activity: [...s.activity, { at: nowOf(s), childId: s.activeChildId, type: 'family' as const, detail: 'encouragement' }] } : {})),
        markEncouragementSeen: (id) => set((s) => ({ encouragements: s.encouragements.map((e) => (e.id === id && !e.seenAt ? { ...e, seenAt: nowOf(s) } : e)) })),

        advanceDemoDays: (days) => set((s) => ({ settings: { ...s.settings, demoDayOffset: s.settings.demoDayOffset + days } })),
        resetDemo: () => { get().recordings.forEach((r) => void deleteBlob(r.id)); set({ ...initial() }) },
      }
    },
    {
      name: 'nawawi-journey:v1',
      version: 1,
      partialize: ({ parentUnlockedUntil: _skip, ...rest }) => Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v !== 'function')) as unknown as AppState,
    },
  ),
)

// ───────────────────────── Selectors
export const useNow = () => useStore((s) => s.settings.demoDayOffset) * DAY + Date.now()
export const useActiveChild = () => useStore((s) => s.children.find((c) => c.id === s.activeChildId) ?? null)
const EMPTY_MAP: ProgressMap = {}
const EMPTY_LIST: RewardMilestone[] = []
export const useProgressMap = () => useStore((s) => (s.activeChildId ? (s.progress[s.activeChildId] ?? EMPTY_MAP) : EMPTY_MAP))
export const useMilestones = () => useStore((s) => (s.activeChildId ? (s.milestones[s.activeChildId] ?? EMPTY_LIST) : EMPTY_LIST))
export const useAgreement = () => useStore((s) => (s.activeChildId ? (s.agreements[s.activeChildId] ?? null) : null))
export const useHadithProgress = (n: number) => useStore((s) => (s.activeChildId ? s.progress[s.activeChildId]?.[n] : undefined)) ?? EMPTY_PROGRESS
const EMPTY_PROGRESS = emptyProgress()
export const useParentUnlocked = () => useStore((s) => s.parentUnlockedUntil > Date.now())

/** Recitation attempts still waiting for a parent, for the active child. */
export function pendingAttempts(map: ProgressMap | undefined) {
  return HADITHS.flatMap((h) => (map?.[h.number]?.attempts ?? []).filter((a) => a.status === 'pending').map((a) => ({ hadith: h.number, attempt: a }))).sort((a, b) => b.attempt.at - a.attempt.at)
}
