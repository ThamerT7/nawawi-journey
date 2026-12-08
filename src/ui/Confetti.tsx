import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStill } from '@/lib/motion'

const COLORS = ['#f3c969', '#ef927e', '#83c5e8', '#b7a9e6', '#38947c', '#fff8e9', '#f9a8c0']
const STAR = 'M10 1l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 14.6 4.6 17.5l1.2-6L1.3 7.3l6.1-.7z'

/**
 * A short celebration: pieces burst up from the middle of the screen, open like a fan, then drift down.
 * `calm` is a gentle fall for quieter moments. Nothing is drawn when the family turned movement off.
 */
export function Confetti({ kind = 'confetti', count = 42 }: { kind?: 'confetti' | 'stars' | 'calm'; count?: number }) {
  const still = useStill()
  const bits = useMemo(() => Array.from({ length: kind === 'calm' ? 14 : count }, (_, i) => {
    const a = ((i * 137.5) % 360) * (Math.PI / 180), reach = 90 + ((i * 53) % 150)
    return {
      dx: Math.cos(a) * reach, up: -(70 + ((i * 71) % 170)) * (0.5 + Math.abs(Math.sin(a)) * 0.6), fall: 420 + ((i * 29) % 260),
      x: (i * 37) % 100, delay: ((i * 53) % 100) / (kind === 'calm' ? 60 : 260), dur: 2.4 + ((i * 29) % 100) / 70, rot: (i * 71) % 360,
      size: 7 + ((i * 13) % 8), color: COLORS[i % COLORS.length], shape: kind === 'stars' ? 'star' : (['rect', 'dot', 'ribbon', 'star'] as const)[i % 4],
    }
  }), [kind, count])
  if (still) return null
  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden" aria-hidden>
      {bits.map((b, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{ left: kind === 'calm' ? `${b.x}%` : '50%', top: kind === 'calm' ? 0 : '34%', width: b.shape === 'ribbon' ? b.size * 0.45 : b.size, height: b.shape === 'rect' ? b.size * 0.5 : b.shape === 'ribbon' ? b.size * 1.6 : b.size, background: b.shape === 'star' ? 'transparent' : b.color, borderRadius: b.shape === 'dot' ? '50%' : 2, color: b.color }}
          initial={{ x: 0, y: kind === 'calm' ? -30 : 0, opacity: 0, rotate: b.rot, scale: 0.4 }}
          animate={kind === 'calm'
            ? { y: '105vh', x: (b.dx / 6), opacity: [0, 1, 1, 0.5], rotate: b.rot + 360, scale: 1 }
            : { x: [0, b.dx * 0.8, b.dx * 1.15], y: [0, b.up, b.fall], opacity: [0, 1, 1, 0], rotate: [b.rot, b.rot + 200, b.rot + 620], scale: [0.4, 1.1, 0.9] }}
          transition={kind === 'calm' ? { duration: b.dur * 1.6, delay: b.delay, ease: 'easeIn' } : { duration: b.dur, delay: b.delay, times: [0, 0.22, 1], ease: ['easeOut', 'easeIn'] }}
        >
          {b.shape === 'star' && <svg viewBox="0 0 20 20" width={b.size + 7} height={b.size + 7}><path fill="currentColor" d={STAR} /></svg>}
        </motion.span>
      ))}
    </div>
  )
}
