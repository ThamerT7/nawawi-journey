import { cn } from '@/lib/util'
import { Pine, TONES, Tree } from '@/art/map/props'

/**
 * The road at first light: far ridges, a path of gold climbing to a star, and dark trees close by.
 * A backdrop for the dark screens (welcome, celebrations). Scenery only.
 * The parent must be a size container (`container-type: size`): `.jb` covers it and keeps the star below the title on wide screens.
 */
export function JourneyBackdrop({ className, dim }: { className?: string; dim?: boolean }) {
  const stars = Array.from({ length: 34 }, (_, k) => ({ x: 10 + ((k * 67) % 372), y: 14 + ((k * 43) % 300), r: k % 5 === 0 ? 1.9 : k % 2 ? 1 : 1.3 }))
  const road = 'M188 830C96 730 318 700 252 612C186 548 134 556 214 514C294 472 290 460 268 420'
  return (
    <svg viewBox="0 0 390 800" className={cn('jb pointer-events-none', className)} aria-hidden>
      <defs>
        <linearGradient id="jb-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#072421" /><stop offset=".42" stopColor="#103f36" /><stop offset=".62" stopColor="#1d6553" /><stop offset=".78" stopColor="#3a8f6c" /></linearGradient>
        <radialGradient id="jb-dawn"><stop offset="0" stopColor="#ffe7a0" stopOpacity=".85" /><stop offset=".35" stopColor="#f3c969" stopOpacity=".35" /><stop offset="1" stopColor="#f3c969" stopOpacity="0" /></radialGradient>
        <linearGradient id="jb-road" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffd466" /><stop offset="1" stopColor="#fff2c2" /></linearGradient>
      </defs>
      <rect width="390" height="800" fill="url(#jb-sky)" />
      <circle cx="268" cy="462" r="250" fill="url(#jb-dawn)" />
      {stars.map((s, k) => <circle key={k} cx={s.x} cy={s.y} r={s.r} fill={k % 4 ? '#e9f7f1' : '#ffe7a0'} className="animate-twinkle" style={{ animationDelay: `${(k * 370) % 3000}ms`, transformOrigin: `${s.x}px ${s.y}px` }} />)}
      {/* far ridges and the star the road is going to */}
      <g transform="translate(0 70)">
        <path d="M-10 486l58-84 46 42 62-84 56 74 44-88q12-10 24 0l52 76 36-34 32 46v454H-10z" fill="#17574a" />
        <path d="M256 346q12-10 24 0l22 32-14-6-12 14-10-12-14 10-12-8z" fill="#f1fbf6" /><path d="M268 341q7 0 12 5l22 32-14-6-12 14z" fill="#c5e6da" />
        <path d="M-10 486l58-84 20 18-34 70zM156 360l22 30-38 60 6-70z" fill="#1f6a57" opacity=".8" />
        <g className="animate-twinkle" style={{ transformOrigin: '268px 318px' }}><circle cx="268" cy="318" r="26" fill="#ffe7a0" opacity=".28" /><path d="M268 300l4.4 10.2 11 1-8.3 7.3 2.5 10.8-9.6-5.7-9.6 5.7 2.5-10.8-8.3-7.3 11-1z" fill="#ffe08a" stroke="#fff8e9" strokeWidth="1.5" strokeLinejoin="round" /></g>
      </g>
      {/* middle hills and the upper road */}
      <path d="M-10 580q84-84 176-40t150-36 84 22v294H-10z" fill="#1b6453" />
      <path d={road} fill="none" stroke="#c9962d" strokeWidth="15" strokeLinecap="round" strokeDasharray="400 2000" strokeDashoffset="-398" />
      <path d={road} fill="none" stroke="url(#jb-road)" strokeWidth="10" strokeLinecap="round" strokeDasharray="400 2000" strokeDashoffset="-398" />
      <path d="M-10 640q104-70 210-24t200-34v218H-10z" fill="#155244" />
      <path d={road} fill="none" stroke="#c9962d" strokeWidth="27" strokeLinecap="round" strokeDasharray="222 2000" strokeDashoffset="-190" />
      <path d={road} fill="none" stroke="url(#jb-road)" strokeWidth="20" strokeLinecap="round" strokeDasharray="222 2000" strokeDashoffset="-190" />
      <path d="M-10 716q110-56 214-14t196-26v124H-10z" fill="#0f4237" />
      <path d={road} fill="none" stroke="#c9962d" strokeWidth="46" strokeLinecap="round" strokeDasharray="200 2000" />
      <path d={road} fill="none" stroke="url(#jb-road)" strokeWidth="37" strokeLinecap="round" strokeDasharray="200 2000" />
      <path d={road} fill="none" stroke="#fffbe6" strokeWidth="4" strokeLinecap="round" strokeDasharray="0.1 16" opacity=".8" />
      {/* near trees */}
      <Pine x={318} y={596} s={0.7} c={TONES.leafNight} /><Pine x={346} y={610} s={0.9} c={TONES.leafNight} /><Pine x={62} y={618} s={0.8} c={TONES.leafNight} /><Tree x={104} y={640} s={0.8} c={TONES.leafNight} />
      <Pine x={30} y={724} s={1.7} c={TONES.leafNight} /><Pine x={78} y={752} s={1.25} c={TONES.leafNight} /><Tree x={356} y={730} s={1.7} c={TONES.leafNight} /><Pine x={306} y={760} s={1.3} c={TONES.leafNight} />
      <path d="M-10 772q120-34 210-12t200-16v60H-10z" fill="#0b3129" />
      {dim && <rect width="390" height="800" fill="#072421" opacity=".45" />}
    </svg>
  )
}
