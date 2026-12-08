import type { ActivityEvent, Agreement, ChildProfile, HadithProgress, LearningPlan, ProgressMap, RewardMilestone, StepId } from '@/domain/types'
import { emptyProgress, STEPS } from '@/engines/progress'
import { exampleMilestones, newMilestone } from '@/engines/rewards'
import { INTERVALS } from '@/engines/srs'
import { hadith, scopeSegments } from '@/content'
import { DAY, startOfDay } from '@/lib/util'

export const defaultPlan = (age: number): LearningPlan => ({
  dailyMinutes: age <= 8 ? 5 : age <= 11 ? 10 : 15,
  days: [0, 1, 2, 3, 4],
  pace: 'steady',
  scope: 'main',
  requirements: { journey: true, memorization: true, understanding: true, application: true, review: false, parentVerification: age <= 8 },
})
export const emptyAgreement = (): Agreement => ({ goals: ['أحفظ الأربعين النووية وأفهم معانيها', 'أعمل بما أتعلمه في بيتي ومدرستي'], childPromise: 'أبذل جهدي وأراجع ما حفظت', parentPromise: 'نشجعك ونستمع لك ونفي بما اتفقنا عليه', parentMessage: '', childSignedAt: null, parentSignedAt: null })

/** A small illustrated gift used as the seeded grand-prize picture until the family uploads its own. */
export const GIFT_IMAGE = `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6f5"/><stop offset="1" stop-color="#fff8e9"/></linearGradient></defs><rect width="320" height="240" fill="url(#g)"/><circle cx="60" cy="50" r="5" fill="#f3c969"/><circle cx="262" cy="70" r="7" fill="#f3c969"/><circle cx="240" cy="32" r="4" fill="#ef927e"/><ellipse cx="160" cy="206" rx="110" ry="14" fill="#174c40" opacity=".12"/><rect x="88" y="104" width="144" height="100" rx="14" fill="#38947c"/><rect x="76" y="84" width="168" height="36" rx="12" fill="#2b7a65"/><rect x="148" y="84" width="24" height="120" fill="#f3c969"/><path d="M160 84c-30-44-66-18-40 0zM160 84c30-44 66-18 40 0z" fill="#ef927e"/><circle cx="160" cy="84" r="9" fill="#d9705b"/></svg>`)}`

function done(now: number, daysAgo: number, opts: Partial<HadithProgress> & { n: number; reviews?: number; dueInDays?: number; verified?: boolean; parentUnderstanding?: boolean }): HadithProgress {
  const at = now - daysAgo * DAY
  const h = hadith(opts.n)
  const segs = scopeSegments(h, 'main')
  const steps = Object.fromEntries(STEPS.map((s, i) => [s.id, at + i * 4 * 60_000])) as Record<StepId, number>
  const reviews = Array.from({ length: opts.reviews ?? 0 }, (_, i) => ({ at: at + (i + 1) * 2 * DAY, result: 'good' as const, by: 'child' as const }))
  return {
    ...emptyProgress(),
    steps,
    segLevel: Object.fromEntries(segs.map((i) => [i, 7])),
    memorization: opts.verified ? 'parent' : 'self',
    understanding: h.meaningQuiz.length ? { attempts: 1, best: 1, passed: true, errors: [] } : { attempts: 0, best: 0, passed: false, errors: [] },
    application: { scenarioPassed: h.applyQuiz.length > 0, challengeDone: true },
    retention: { intervalIndex: Math.min(INTERVALS.length - 1, opts.reviews ?? 0), dueAt: startOfDay(now) + (opts.dueInDays ?? 3) * DAY, reviews, lapses: 0 },
    attempts: [{ id: `seed-${opts.n}`, at: at + 40 * 60_000, recordingId: null, hasAudio: false, selfMissed: [], selfRating: 'all', status: opts.verified ? 'approved' : 'pending', parentVerdict: opts.verified ? 'accurate' : undefined, demo: true }],
    parent: { verified: !!opts.verified, at: opts.verified ? at + DAY : undefined, understanding: opts.parentUnderstanding ? 'shown' : undefined },
    startedAt: at,
    completedAt: at + 45 * 60_000,
    ...Object.fromEntries(Object.entries(opts).filter(([k]) => !['n', 'reviews', 'dueInDays', 'verified', 'parentUnderstanding'].includes(k))),
  }
}

export interface Seed {
  children: ChildProfile[]
  progress: Record<string, ProgressMap>
  milestones: Record<string, RewardMilestone[]>
  agreements: Record<string, Agreement>
  activity: ActivityEvent[]
}

/** Two demonstration children so every journey can be explored immediately. */
export function buildSeed(now: number): Seed {
  const jood: ChildProfile = { id: 'child_jood', name: 'جود', age: 9, avatar: 'gazelle', reading: 'fluent', level: 'some', createdAt: now - 21 * DAY, plan: { ...defaultPlan(9) } }
  const faris: ChildProfile = { id: 'child_faris', name: 'فارس', age: 7, avatar: 'fox', reading: 'beginner', level: 'new', createdAt: now - 2 * DAY, plan: { ...defaultPlan(7) } }

  // جود: three hadiths complete, one waiting for a parent to listen, and the long hadith half-way.
  const h2 = hadith(2)
  const h2segs = [...h2.sessions[0].segments, ...h2.sessions[1].segments]
  const joodProgress: ProgressMap = {
    1: done(now, 16, { n: 1, reviews: 2, dueInDays: 0, verified: true }),
    3: done(now, 11, { n: 3, reviews: 1, dueInDays: 0, verified: true, parentUnderstanding: true }),
    4: done(now, 7, { n: 4, reviews: 1, dueInDays: 3, verified: true, parentUnderstanding: true }),
    5: {
      ...done(now, 1, { n: 5, reviews: 0, dueInDays: 1 }),
      completedAt: undefined,
      attempts: [{ id: 'seed-5', at: now - 20 * 60 * 60_000, recordingId: null, hasAudio: false, selfMissed: [], selfRating: 'all', status: 'pending', demo: true }],
    },
    2: {
      ...emptyProgress(),
      steps: { discover: now - 5 * DAY, listen: now - 5 * DAY + 300_000 },
      segLevel: Object.fromEntries(h2segs.map((i) => [i, 7])),
      segLapses: { [h2.sessions[1].segments[1]]: 3, [h2.sessions[1].segments[4]]: 2 },
      memorization: 'learning',
      startedAt: now - 5 * DAY,
    },
  }
  // dropped from startOfDay so they are due right now
  joodProgress[1].retention.dueAt = startOfDay(now) - 1
  joodProgress[3].retention.dueAt = startOfDay(now) - 1

  const joodMilestones = [
    newMilestone({ id: 'ms_jood_1', requiredCount: 5, title: 'الخمسة الأولى', rewardName: 'وجبة من اختياري', rewardDescription: 'تختار جود المطعم والطبق', message: 'أنا فخورة بمثابرتك يا جود، وأسأل الله أن يجعل ما تعلمتِه نورًا في حياتك.' }),
    ...exampleMilestones('PlayStation 5').slice(1).map((m) => (m.isGrand ? { ...m, image: GIFT_IMAGE, message: 'نهاية الطريق بداية جميلة. نحبك ونفخر بك.' } : m)),
  ]
  const farisMilestones = exampleMilestones('رحلة إلى مدينة الألعاب').map((m) => (m.isGrand ? { ...m, image: GIFT_IMAGE } : m))

  const ev = (daysAgo: number, type: ActivityEvent['type'], hadithN?: number, detail?: string): ActivityEvent => ({ at: now - daysAgo * DAY + 3_600_000, childId: jood.id, type, hadith: hadithN, detail })
  const activity: ActivityEvent[] = [
    ev(16, 'recite', 1), ev(15, 'verify', 1), ev(11, 'recite', 3), ev(10, 'verify', 3), ev(9, 'review', 1),
    ev(7, 'recite', 4), ev(6, 'verify', 4), ev(6, 'test', 4), ev(5, 'step', 2, 'discover'), ev(5, 'step', 2, 'listen'), ev(4, 'step', 2, 'memorize'),
    ev(4, 'review', 3), ev(3, 'step', 2, 'memorize'), ev(3, 'game', 2, 'arrange'), ev(2, 'review', 1), ev(1, 'step', 5, 'memorize'), ev(1, 'recite', 5), ev(1, 'game', 5, 'missing'),
  ]

  return {
    children: [jood, faris],
    progress: { [jood.id]: joodProgress, [faris.id]: {} },
    milestones: { [jood.id]: joodMilestones, [faris.id]: farisMilestones },
    agreements: {
      [jood.id]: { ...emptyAgreement(), parentMessage: 'يا جود، هذا عهد بيننا: نمشي الطريق معًا خطوة خطوة، ونفرح بكل محطة تصلين إليها.', childSignedAt: now - 20 * DAY, parentSignedAt: now - 20 * DAY },
      [faris.id]: emptyAgreement(),
    },
    activity,
  }
}
