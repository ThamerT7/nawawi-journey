import { cn } from '@/lib/util'

/** A small medallion for each world: the same seven pictures on the map's signposts, the banner and the world pages. */
export function WorldEmblem({ id, size = 40, className }: { id: number; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={cn('shrink-0', className)} aria-hidden>
      <defs><clipPath id={`we${id}`}><circle cx="24" cy="24" r="21" /></clipPath></defs>
      <circle cx="24" cy="25.5" r="23" fill="#0c2f28" opacity=".22" />
      <circle cx="24" cy="24" r="23" fill="#fffdf7" />
      <g clipPath={`url(#we${id})`}>
        {id === 1 && (<><rect width="48" height="48" fill="#bfe6f5" /><circle cx="33" cy="20" r="8" fill="#f3c969" /><circle cx="33" cy="20" r="12" fill="#f3c969" opacity=".3" /><path d="M0 34q12-12 24-4t24-6v24H0z" fill="#8fd39a" /><path d="M0 40q14-8 26-3t22-4v15H0z" fill="#57b983" /><path d="M15 38v-8" stroke="#2f8b62" strokeWidth="2.2" strokeLinecap="round" /><path d="M15 31q-6-1-7-6 6 0 7 6zM15 33q5-2 7-6-6 0-7 6z" fill="#2f8b62" /></>)}
        {id === 2 && (<><rect width="48" height="48" fill="#a8dccf" /><path d="M0 36q24-8 48 0v12H0z" fill="#2f816a" />{[[13, 0.85], [35, 0.8], [24, 1.15]].map(([x, s], i) => <g key={i} transform={`translate(${x} 40) scale(${s})`}><rect x="-1.5" y="-4" width="3" height="5" fill="#7a4d24" /><path d="M0-24l8 10h-4l6 9h-20l6-9h-4z" fill={i === 2 ? '#2a7b67' : '#1d5f51'} /><path d="M0-24l8 10h-4l6 9H0z" fill="#000" opacity=".14" /></g>)}</>)}
        {id === 3 && (<><rect width="48" height="48" fill="#9ad4ee" /><path d="M0 30q12-5 24 0t24 0v18H0z" fill="#3aa5d1" /><ellipse cx="24" cy="40" rx="20" ry="8" fill="#f7e1a8" /><path d="M23 38q-3-10 1-18" stroke="#a9773f" strokeWidth="2.6" strokeLinecap="round" fill="none" />{[-150, -30, -178, -2, -100].map((a) => <path key={a} transform={`translate(24 20) rotate(${a})`} d="M0 0q6-5 12 1.5-6-1.5-12 0z" fill="#2f8b62" />)}<circle cx="37" cy="13" r="5" fill="#fff3c4" /></>)}
        {id === 4 && (<><rect width="48" height="48" fill="#c9c0ee" /><path d="M-2 44L16 18l8 10 8-14 18 30z" fill="#8880c4" /><path d="M32 14l18 30H30z" fill="#6b63a8" /><path d="M16 18l5 6.5-3 1.5-3-2.5-3 2zM32 14l6 10-4-1.5-3 3-3-4z" fill="#fbfaff" /><path d="M0 44h48v6H0z" fill="#b5aee2" /></>)}
        {id === 5 && (<><rect width="48" height="48" fill="#f6c6a8" /><circle cx="36" cy="13" r="7" fill="#fbe7c9" opacity=".8" /><rect x="8" y="30" width="26" height="18" fill="#f9e3c8" /><path d="M11 30q-1-12 10-17 11 5 10 17z" fill="#3f9c8a" /><path d="M21 13v-4" stroke="#d9a63a" strokeWidth="1.5" /><circle cx="21" cy="8" r="1.5" fill="#f3c969" /><rect x="36" y="20" width="6" height="28" fill="#fde2cf" /><path d="M35.5 20q3.5-7 7 0z" fill="#3f9c8a" /><path d="M18 48v-8a3 3 0 016 0v8z" fill="#8f5c2c" /></>)}
        {id === 6 && (<><rect width="48" height="48" fill="#d6f2b6" /><path d="M0 38q24-8 48 0v10H0z" fill="#8fd287" /><path d="M24 44V28" stroke="#2f8b62" strokeWidth="2.4" strokeLinecap="round" /><path d="M24 38q-7-1-8-7 7 0 8 7zM24 36q7-1 8-7-7 0-8 7z" fill="#3a9a5c" />{[0, 60, 120, 180, 240, 300].map((a) => <ellipse key={a} cx="24" cy="13" rx="4.2" ry="6" fill={a % 120 ? '#f9a8c0' : '#ef7e6b'} transform={`rotate(${a} 24 20)`} />)}<circle cx="24" cy="20" r="4" fill="#f3c969" /></>)}
        {id === 7 && (<><rect width="48" height="48" fill="#123a34" />{[[8, 10], [40, 22], [14, 26], [36, 8], [6, 34]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 1 : 1.4} fill="#e9f7f1" />)}<path d="M-2 48L24 24l26 24z" fill="#27695a" /><path d="M24 24l26 24H26z" fill="#1a4f44" /><path d="M24 24l7 6.5-4 .5-3 3-3-3-4-.5z" fill="#f1fbf6" /><path d="M24 5l2.3 5 5.4.6-4 3.7 1.1 5.4-4.8-2.8-4.8 2.8 1.1-5.4-4-3.7 5.4-.6z" fill="#f3c969" /></>)}
      </g>
      <circle cx="24" cy="24" r="21" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" />
    </svg>
  )
}
