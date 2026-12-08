import type { HadithProgress, ProgressMap, RewardMilestone, RewardState } from '@/domain/types'
import { HADITHS } from '@/content'
import { uid } from '@/lib/util'
import { get, isMemorized, isReviewed, isUnderstood } from './progress'

/** A hadith counts toward a milestone only when it meets that milestone's learning requirements. */
export function qualifies(p: HadithProgress, req: RewardMilestone['requires']): boolean {
  if (!p.startedAt) return false
  if (req.memorized && !isMemorized(p)) return false
  if (req.understood && !isUnderstood(p)) return false
  if (req.reviewed && !isReviewed(p)) return false
  if (req.parentVerified && !p.parent.verified) return false
  return req.memorized || req.understood || req.reviewed || req.parentVerified
}

export interface MilestoneProgress { count: number; needed: number; remaining: number; specificMissing: number[]; eligible: boolean; state: RewardState; ratio: number }

export function milestoneProgress(m: RewardMilestone, map: ProgressMap | undefined): MilestoneProgress {
  const count = HADITHS.filter((h) => qualifies(get(map, h.number), m.requires)).length
  const specificMissing = m.specificHadiths.filter((n) => !qualifies(get(map, n), m.requires))
  const eligible = count >= m.requiredCount && specificMissing.length === 0
  const remaining = Math.max(0, m.requiredCount - count, specificMissing.length)
  const earned = m.earnedAt !== null
  const state: RewardState = m.deliveredAt
    ? 'delivered'
    : m.approvedAt || (earned && !m.needsApproval)
      ? 'approved'
      : earned
        ? 'ready'
        : remaining <= 2 && count > 0
          ? 'near'
          : 'locked'
  return { count: Math.min(count, m.requiredCount), needed: m.requiredCount, remaining: earned ? 0 : remaining, specificMissing, eligible, state, ratio: earned ? 1 : Math.min(1, count / Math.max(1, m.requiredCount)) }
}

export const REWARD_STATE_LABEL: Record<RewardState, string> = {
  locked: 'لم تُفتح بعد',
  near: 'اقتربت منها',
  ready: 'جاهزة للاعتماد',
  approved: 'تم اعتمادها',
  delivered: 'تم استلامها',
}

export const sortMilestones = (list: RewardMilestone[]) => [...list].sort((a, b) => Number(a.isGrand) - Number(b.isGrand) || a.requiredCount - b.requiredCount)
export const grandPrize = (list: RewardMilestone[]) => list.find((m) => m.isGrand) ?? null
/** The first reward the child has not earned yet. */
export const nextMilestone = (list: RewardMilestone[]) => sortMilestones(list).find((m) => !m.earnedAt) ?? null

export function newMilestone(patch: Partial<RewardMilestone> = {}): RewardMilestone {
  return {
    id: uid('ms'), title: 'محطة إنجاز', requiredCount: 6, specificHadiths: [],
    requires: { memorized: true, understood: true, reviewed: false, parentVerified: false },
    needsApproval: true, rewardName: '', rewardDescription: '', image: null, message: '', voiceMessageId: null,
    celebration: 'confetti', isGrand: false, earnedAt: null, approvedAt: null, deliveredAt: null, celebratedAt: null,
    ...patch,
  }
}

/** The example reward journey from the product brief. Families replace it with their own. */
export function exampleMilestones(grand = 'الجائزة الكبرى'): RewardMilestone[] {
  const rows: [number, string, string][] = [
    [6, 'أول ستة أحاديث', 'وجبة من اختياري'],
    [12, 'اثنا عشر حديثًا', 'يوم ترفيهي'],
    [18, 'نصف الطريق تقريبًا', 'لعبة جديدة'],
    [24, 'أربعة وعشرون حديثًا', 'رحلة عائلية'],
    [30, 'ثلاثون حديثًا', 'دراجة جديدة'],
    [36, 'ستة وثلاثون حديثًا', 'يوم مغامرات'],
  ]
  return [
    ...rows.map(([requiredCount, title, rewardName]) => newMilestone({ requiredCount, title, rewardName })),
    newMilestone({ requiredCount: 42, title: 'ختام الطريق', rewardName: grand, isGrand: true, celebration: 'stars', requires: { memorized: true, understood: true, reviewed: true, parentVerified: false } }),
  ]
}
