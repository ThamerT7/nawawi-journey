import { cn } from '@/lib/util'
import type { RewardState } from '@/domain/types'

/** Treasure chest for reward milestones. Shape and lid change with state, not only colour. */
export function Chest({ state = 'locked', size = 72, className, grand }: { state?: RewardState; size?: number; className?: string; grand?: boolean }) {
  const open = state === 'approved' || state === 'delivered'
  const glow = state === 'near' || state === 'ready'
  const locked = state === 'locked'
  // [light, body, shade, band, band shade]
  const [hi, wood, dark, band, bandDark] = locked ? ['#d6c8aa', '#b9a88a', '#958567', '#a89c86', '#857a66'] : grand ? ['#ffe08a', '#e9b33f', '#b17f1f', '#fff3c4', '#d9a63a'] : ['#e0a868', '#c98a4b', '#96602c', '#f3c969', '#c9962d']
  const top = open ? 30 : 40
  return (
    <svg viewBox="0 0 90 84" width={size} height={size * 0.93} className={cn(className)} aria-hidden>
      {glow && <circle cx="45" cy="46" r="42" fill="#ffe08a" opacity=".4" className="animate-twinkle" style={{ transformOrigin: '45px 46px' }} />}
      <ellipse cx="47" cy="77" rx="32" ry="5" fill="#0c2f28" opacity=".2" />
      {open ? (
        <g>
          {/* lid thrown back, light and treasure inside */}
          <path d="M18 31l7-22h40l7 22z" fill={dark} /><path d="M22 31l5-17h36l5 17z" fill={wood} /><path d="M40 9h10v22H40z" fill={band} opacity=".9" />
          <path d="M22 32h46l-3-9H25z" fill="#fff3c4" /><ellipse cx="45" cy="29" rx="20" ry="6" fill="#fff" opacity=".7" />
          <g className="animate-twinkle" style={{ transformOrigin: '45px 12px' }}><path d="M45 2l2.6 6.4 6.9.6-5.3 4.5 1.6 6.7L45 16.6l-5.8 3.6 1.6-6.7-5.3-4.5 6.9-.6z" fill="#f3c969" stroke="#b17f1f" strokeWidth="1" strokeLinejoin="round" /></g>
          <circle cx="29" cy="25" r="4.5" fill="#f3c969" stroke="#b17f1f" strokeWidth="1" /><circle cx="61" cy="24" r="3.6" fill="#ef7e6b" /><circle cx="60" cy="23" r="1.2" fill="#fff" opacity=".7" /><path d="M50 22l4 3.5-4 3.5-4-3.5z" fill="#7fcdea" /><circle cx="37" cy="27" r="2.8" fill="#b7a9e6" />
        </g>
      ) : (
        <g>
          <path d="M16 41c0-15 12-24 29-24s29 9 29 24z" fill={wood} /><path d="M58 20c10 4 16 11 16 21H60z" fill={dark} opacity=".55" />
          <path d="M22 34c2-8 9-13 19-14" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="3" strokeLinecap="round" />
          <path d="M26 41V24c1-1 4-3 7-4v21zM57 41V20c3 1 6 3 7 4v17z" fill={band} /><path d="M61 41V22l3 2v17z" fill={bandDark} />
        </g>
      )}
      <rect x="16" y={top} width="58" height={74 - top} rx="6" fill={wood} /><path d={`M60 ${top}h8a6 6 0 016 6v${62 - top}a6 6 0 01-6 6h-8z`} fill={dark} opacity=".5" />
      <rect x="16" y={top} width="58" height="7" fill={dark} /><rect x="16" y={top} width="58" height="2.5" fill={hi} opacity=".7" />
      <path d={`M19 ${top + 16}h52M19 ${top + 25}h52`} stroke={dark} strokeWidth="1.2" opacity=".5" />
      <rect x="26" y={top} width="7" height={74 - top} fill={band} /><rect x="57" y={top} width="7" height={74 - top} fill={band} /><rect x="61" y={top} width="3" height={74 - top} fill={bandDark} />
      {[top + 12, 68].map((y) => [29.5, 60.5].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.5" fill={bandDark} />))}
      {/* lock plate */}
      <rect x="37" y={top - 4} width="16" height="18" rx="4.5" fill={locked ? '#cfc4ad' : '#ffe08a'} stroke={locked ? '#857a66' : '#b17f1f'} strokeWidth="1.5" />
      <rect x="39.5" y={top - 2} width="5" height="4" rx="2" fill="#fff" opacity=".6" />
      {locked ? <circle cx="45" cy={top + 5} r="2.6" fill="#6f6553" /> : <path d={`M45 ${top + 2.5}a2.4 2.4 0 011.2 4.5l.8 4h-4l.8-4a2.4 2.4 0 011.2-4.5z`} fill="#8a6410" />}
      {state === 'delivered' && <g><circle cx="66" cy="62" r="10" fill="#38947c" stroke="#fff" strokeWidth="2.5" /><path d="M61 62l3.5 3.5 6.5-7" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" /></g>}
    </svg>
  )
}
