import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpenText, Brain, HandHeart, Headphones, Lightbulb, Mic, Puzzle, Telescope } from 'lucide-react'
import type { StepId } from '@/domain/types'
import type { Hadith } from '@/content'
import { STEPS } from '@/engines/progress'
import { useHadithProgress, useStore } from '@/store'
import { R } from '@/routes'
import { ar, cn } from '@/lib/util'
import { Screen } from '@/ui/kit'

export const STEP_ICON: Record<StepId, typeof Mic> = { discover: Telescope, listen: Headphones, memorize: Brain, understand: Lightbulb, story: BookOpenText, play: Puzzle, apply: HandHeart, recite: Mic }

/** Frame shared by the eight steps: where am I in this station, and what is left. */
export function StepShell({ h, step, children, footer }: { h: Hadith; step: StepId; children: ReactNode; footer?: ReactNode }) {
  const nav = useNavigate()
  const p = useHadithProgress(h.number)
  const idx = STEPS.findIndex((s) => s.id === step)
  return (
    <Screen
      back={R.hadith(h.number)}
      title={STEPS[idx].label}
      subtitle={`الحديث ${ar(h.number)} · ${h.title}`}
      right={<span className="rounded-full bg-mint px-2.5 py-1 text-xs font-bold text-forest">{ar(idx + 1)} / ٨</span>}
      header={
        <nav className="flex shrink-0 items-center gap-1 px-4 pb-3" aria-label="خطوات المحطة">
          {STEPS.map((s, i) => {
            const I = STEP_ICON[s.id]
            const done = !!p.steps[s.id]
            return (
              <button key={s.id} onClick={() => nav(R.step(h.number, s.id))} aria-label={`${s.label}${done ? ' (تمت)' : ''}`} aria-current={i === idx ? 'step' : undefined} className={cn('grid h-9 flex-1 place-items-center rounded-xl transition', i === idx ? 'bg-forest text-sun' : done ? 'bg-emerald text-white' : 'bg-forest/8 text-ink-soft')}>
                <I size={16} />
              </button>
            )
          })}
        </nav>
      }
      footer={footer}
    >
      {children}
    </Screen>
  )
}

/** Completes a step and walks to the next one (or to the station summary after the last). */
export function useAdvance(n: number, step: StepId) {
  const nav = useNavigate()
  const completeStep = useStore((s) => s.completeStep)
  return () => {
    completeStep(n, step)
    const i = STEPS.findIndex((s) => s.id === step)
    nav(i + 1 < STEPS.length ? R.step(n, STEPS[i + 1].id) : R.hadithDone(n))
  }
}
