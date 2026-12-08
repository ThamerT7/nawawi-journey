import { cn } from '@/lib/util'

/** Brand mark: the numeral ٤٠ carried by a winding path with milestones and a destination star. */
export function Logo({ size = 160, className, onDark }: { size?: number; className?: string; onDark?: boolean }) {
  const ink = onDark ? '#fff8e9' : '#174c40'
  return (
    <svg viewBox="0 0 200 170" width={size} height={size * 0.85} className={cn(className)} role="img" aria-label="طريق الأربعين النووية">
      <path d="M22 150c40 6 44-22 76-24s40-22 70-26" fill="none" stroke={onDark ? '#2b7a65' : '#dff1ea'} strokeWidth="22" strokeLinecap="round" />
      <path d="M22 150c40 6 44-22 76-24s40-22 70-26" fill="none" stroke="#f3c969" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 13" />
      <circle cx="22" cy="150" r="8" fill="#ef927e" /><circle cx="98" cy="126" r="7" fill="#83c5e8" /><circle cx="168" cy="100" r="9" fill="#38947c" stroke={ink} strokeWidth="3" />
      <text x="100" y="92" textAnchor="middle" fontFamily="'Baloo Bhaijaan 2 Variable', sans-serif" fontWeight="800" fontSize="104" fill={ink} style={{ letterSpacing: 2 }}>٤٠</text>
      <path d="M168 62l3.4 8.4 9 .8-6.9 5.9 2.1 8.8-7.6-4.7-7.6 4.7 2.1-8.8-6.9-5.9 9-.8z" fill="#f3c969" stroke={ink} strokeWidth="2.5" strokeLinejoin="round" className="animate-twinkle" style={{ transformOrigin: '168px 74px' }} />
    </svg>
  )
}
