import { BadgeCheck, BookOpen, Brain, Check, CheckCheck, Circle, Clock3, HandHeart, Lightbulb, RefreshCw, RotateCcw, Sparkle } from 'lucide-react'
import type { DimLevel, HadithProgress, HadithStatus } from '@/domain/types'
import { PART_LABEL, type Hadith } from '@/content'
import { DIM_LABEL, DIM_LEVEL_LABEL, STATUS_META, dims, type Dims } from '@/engines/progress'
import { cn } from '@/lib/util'

const STATUS_ICON: Record<HadithStatus, typeof Check> = {
  'not-started': Circle, learning: BookOpen, memorizing: Brain, memorized: Check, understood: Lightbulb, 'needs-review': RotateCcw, complete: CheckCheck, 'parent-verified': BadgeCheck,
}
export function StatusIcon({ status, size = 14 }: { status: HadithStatus; size?: number }) {
  const I = STATUS_ICON[status]
  return <I size={size} aria-hidden />
}
export function StatusBadge({ status, className }: { status: HadithStatus; className?: string }) {
  const m = STATUS_META[status]
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.72rem] font-semibold leading-none', m.tone, className)} style={{ background: m.fill, boxShadow: `inset 0 0 0 1.5px ${m.ring}` }}>
      <StatusIcon status={status} size={12} />
      {m.label}
    </span>
  )
}

const DIM_ICON = { memorization: Brain, understanding: Lightbulb, application: HandHeart, retention: RefreshCw } as const
/** One learning dimension. Level is carried by fill, border style and a corner mark — not colour alone. */
export function DimDot({ dim, level, size = 30, showLabel }: { dim: keyof Dims; level: DimLevel; size?: number; showLabel?: boolean }) {
  const I = DIM_ICON[dim]
  const style = {
    none: 'border-2 border-dashed border-forest/25 text-forest/35 bg-transparent',
    partial: 'border-2 border-sun-deep text-[#8a6410] bg-[#fdf0cc]',
    done: 'border-2 border-emerald bg-emerald text-white',
    verified: 'border-2 border-forest bg-forest text-sun',
    due: 'border-2 border-coral-deep bg-[#fde3dc] text-coral-deep',
  }[level]
  return (
    <span className="inline-flex flex-col items-center gap-1" title={`${DIM_LABEL[dim]}: ${DIM_LEVEL_LABEL[level]}`}>
      <span className={cn('relative grid place-items-center rounded-full', style)} style={{ width: size, height: size }} role="img" aria-label={`${DIM_LABEL[dim]}: ${DIM_LEVEL_LABEL[level]}`}>
        <I size={size * 0.5} aria-hidden />
        {level === 'verified' && <BadgeCheck size={size * 0.42} className="absolute -bottom-1 -left-1 rounded-full bg-sun text-forest" aria-hidden />}
        {level === 'due' && <Clock3 size={size * 0.42} className="absolute -bottom-1 -left-1 rounded-full bg-coral text-white" aria-hidden />}
      </span>
      {showLabel && <span className="text-[0.65rem] font-medium text-ink-soft">{DIM_LABEL[dim]}</span>}
    </span>
  )
}
export function DimRow({ p, h, now, size, showLabel, className }: { p: HadithProgress; h: Hadith; now: number; size?: number; showLabel?: boolean; className?: string }) {
  const d = dims(p, h, now)
  return (
    <span className={cn('inline-flex items-start gap-1.5', className)}>
      {(Object.keys(DIM_LABEL) as (keyof Dims)[]).map((k) => <DimDot key={k} dim={k} level={d[k]} size={size} showLabel={showLabel} />)}
    </span>
  )
}

const PART_STYLE = {
  isnad: 'text-ink-soft',
  matn: 'text-forest',
  takhrij: 'text-ink-soft',
  athar: 'text-forest/90',
} as const

/**
 * The verified hadith, shown part by part so narrator, hadith text and source are never confused.
 * `scope` hides narrator and citation when the family memorizes the main text only.
 */
export function HadithParts({ h, scope = 'full', size = 'md', className, labels = true }: { h: Hadith; scope?: 'full' | 'main' | 'matn-all'; size?: 'sm' | 'md' | 'lg'; className?: string; labels?: boolean }) {
  const parts = h.parts.filter((p) => scope === 'full' || (scope === 'main' ? p.kind === 'matn' && !p.secondary : p.kind === 'matn' || p.kind === 'athar'))
  const big = { sm: 'text-xl', md: 'text-2xl', lg: 'text-[1.75rem]' }[size]
  const small = { sm: 'text-base', md: 'text-lg', lg: 'text-xl' }[size]
  return (
    <div className={cn('space-y-3', className)} dir="rtl" lang="ar">
      {parts.map((p, i) => (
        <div key={i}>
          {labels && (
            <div className="mb-0.5 flex items-center gap-1.5 text-[0.68rem] font-semibold tracking-wide text-ink-soft/80">
              <Sparkle size={10} className={p.kind === 'matn' ? 'text-sun-deep' : 'text-ink-soft/50'} aria-hidden />
              {p.secondary && p.kind === 'matn' ? 'رواية أخرى' : PART_LABEL[p.kind]}
            </div>
          )}
          <p className={cn('hadith', PART_STYLE[p.kind], p.kind === 'matn' || p.kind === 'athar' ? big : small, p.kind === 'matn' && !p.secondary && 'font-bold')}>{p.text}</p>
        </div>
      ))}
    </div>
  )
}

/** A single run of hadith words with optional per-word state, used by the memorization lab and games. */
export function Words({ text, className, hidden, highlight, firstOnly, onWord }: { text: string; className?: string; hidden?: (i: number) => boolean; highlight?: number; firstOnly?: boolean; onWord?: (i: number, w: string) => void }) {
  const words = text.split(' ')
  return (
    <span className={cn('hadith', className)} dir="rtl" lang="ar">
      {words.map((w, i) => {
        const hide = firstOnly ? i > 0 : hidden?.(i)
        return (
          <span key={i}>
            <span
              onClick={onWord ? () => onWord(i, w) : undefined}
              className={cn('rounded-md px-0.5 transition-colors', highlight === i && 'bg-sun/60', hide && 'select-none rounded-lg bg-forest/10 text-transparent', onWord && 'cursor-pointer')}
              aria-hidden={hide || undefined}
            >
              {w}
            </span>{' '}
          </span>
        )
      })}
    </span>
  )
}
