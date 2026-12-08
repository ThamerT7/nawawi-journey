import type { AvatarId } from '@/domain/types'
import { cn } from '@/lib/util'

interface Spec { name: string; bg: string; fur: string; inner: string; ears: 'point' | 'round' | 'long' | 'tuft' | 'horn' | 'none'; beak?: boolean; mask?: string }
export const AVATARS: Record<AvatarId, Spec> = {
  fox: { name: 'الثعلب', bg: '#fde3dc', fur: '#ef927e', inner: '#fff8e9', ears: 'point', mask: '#fff8e9' },
  owl: { name: 'البومة', bg: '#ebe6fa', fur: '#8f7fd0', inner: '#fff8e9', ears: 'tuft', beak: true, mask: '#fff8e9' },
  cat: { name: 'القطة', bg: '#fdf0cc', fur: '#e0a955', inner: '#fde3dc', ears: 'point' },
  rabbit: { name: 'الأرنب', bg: '#d8eefa', fur: '#f4f1ea', inner: '#f7b3a3', ears: 'long' },
  bear: { name: 'الدب', bg: '#dff1ea', fur: '#a9785a', inner: '#e8cdb6', ears: 'round', mask: '#e8cdb6' },
  gazelle: { name: 'الغزالة', bg: '#fff0d6', fur: '#d9a574', inner: '#fff8e9', ears: 'horn', mask: '#fff8e9' },
  turtle: { name: 'السلحفاة', bg: '#dff1ea', fur: '#6fba7b', inner: '#c9e9dd', ears: 'none' },
  falcon: { name: 'الصقر', bg: '#e6eef0', fur: '#7d6a58', inner: '#fff8e9', ears: 'none', beak: true, mask: '#fff8e9' },
}

/** Friendly animal avatars — original, simple, and never a depiction of a real child. */
export function Avatar({ id, size = 56, className, ring }: { id: AvatarId; size?: number; className?: string; ring?: boolean }) {
  const a = AVATARS[id] ?? AVATARS.fox
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} className={cn('shrink-0 rounded-full', ring && 'ring-4 ring-sun', className)} role="img" aria-label={a.name}>
      <circle cx="40" cy="40" r="40" fill={a.bg} />
      {a.ears === 'point' && (<><path d="M18 34L16 10l20 14z" fill={a.fur} /><path d="M62 34l2-24-20 14z" fill={a.fur} /><path d="M21 28l-1-11 10 7z" fill={a.inner} /><path d="M59 28l1-11-10 7z" fill={a.inner} /></>)}
      {a.ears === 'round' && (<><circle cx="20" cy="22" r="10" fill={a.fur} /><circle cx="60" cy="22" r="10" fill={a.fur} /><circle cx="20" cy="22" r="5" fill={a.inner} /><circle cx="60" cy="22" r="5" fill={a.inner} /></>)}
      {a.ears === 'long' && (<><rect x="22" y="2" width="12" height="34" rx="6" fill={a.fur} /><rect x="46" y="2" width="12" height="34" rx="6" fill={a.fur} /><rect x="25.5" y="8" width="5" height="22" rx="2.5" fill={a.inner} /><rect x="49.5" y="8" width="5" height="22" rx="2.5" fill={a.inner} /></>)}
      {a.ears === 'tuft' && (<><path d="M18 30l2-18 14 10z" fill={a.fur} /><path d="M62 30l-2-18-14 10z" fill={a.fur} /></>)}
      {a.ears === 'horn' && (<><path d="M30 24c-4-8-3-14 0-20 1 8 4 12 6 18z" fill="#8a6a4a" /><path d="M50 24c4-8 3-14 0-20-1 8-4 12-6 18z" fill="#8a6a4a" /><ellipse cx="17" cy="32" rx="8" ry="5" fill={a.fur} transform="rotate(-24 17 32)" /><ellipse cx="63" cy="32" rx="8" ry="5" fill={a.fur} transform="rotate(24 63 32)" /></>)}
      <ellipse cx="40" cy="45" rx="25" ry="23" fill={a.fur} />
      {id === 'turtle' && <path d="M17 40a23 20 0 0146 0z" fill="#3f9c7d" />}
      {a.mask && <path d="M40 68c-10 0-18-5-21-12 6 1 10-2 13-8 2 4 5 6 8 6s6-2 8-6c3 6 7 9 13 8-3 7-11 12-21 12z" fill={a.mask} />}
      {id === 'owl' && (<><circle cx="30" cy="42" r="9" fill="#fff8e9" /><circle cx="50" cy="42" r="9" fill="#fff8e9" /></>)}
      <circle cx="30" cy="43" r="3.6" fill="#253b36" /><circle cx="50" cy="43" r="3.6" fill="#253b36" />
      <circle cx="31.2" cy="41.8" r="1.2" fill="#fff" /><circle cx="51.2" cy="41.8" r="1.2" fill="#fff" />
      {a.beak ? <path d="M36 49h8l-4 7z" fill="#f3c969" /> : (<><ellipse cx="40" cy="51" rx="3" ry="2.2" fill="#253b36" /><path d="M35 55q5 4 10 0" stroke="#253b36" strokeWidth="1.8" strokeLinecap="round" fill="none" /></>)}
      <circle cx="23" cy="52" r="3.2" fill="#f7b3a3" opacity=".7" /><circle cx="57" cy="52" r="3.2" fill="#f7b3a3" opacity=".7" />
    </svg>
  )
}
