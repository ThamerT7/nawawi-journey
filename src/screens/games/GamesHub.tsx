import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ChevronLeft, Sparkles } from 'lucide-react'
import { recommend } from '@/engines/adaptive'
import { nextHadith } from '@/engines/progress'
import { hadith, worldOf } from '@/content'
import { useActiveChild, useNow, useProgressMap } from '@/store'
import { Screen, SectionTitle, Sheet } from '@/ui/kit'
import { Guide } from '@/art/Guide'
import { ageBand, ar } from '@/lib/util'
import { R } from '@/routes'
import { GAMES, GROUPS, type GameDef } from './catalog'
import { HadithPicker } from './HadithPicker'

function GameCard({ g, onOpen, i }: { g: GameDef; onOpen: () => void; i: number }) {
  const I = g.icon
  return (
    <motion.button
      onClick={onOpen}
      initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.035 }} whileTap={{ scale: 0.96 }}
      className="relative flex min-h-32 flex-col items-start gap-2 overflow-hidden rounded-3xl p-3.5 text-start shadow-card"
      style={{ background: g.tint }}
    >
      <span className="pointer-events-none absolute -bottom-5 -left-5 size-20 rounded-full opacity-25" style={{ background: g.ink }} aria-hidden />
      <span className="grid size-12 place-items-center rounded-2xl bg-paper shadow-soft" style={{ color: g.ink }}><I size={24} aria-hidden /></span>
      <span>
        <span className="block font-display text-[1.05rem] font-extrabold leading-tight text-forest">{g.name}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-ink-soft">{g.blurb}</span>
      </span>
    </motion.button>
  )
}

/** تحدياتي — the games tab. */
export function GamesHub() {
  const nav = useNavigate()
  const child = useActiveChild()
  const map = useProgressMap()
  const now = useNow()
  const [pick, setPick] = useState<GameDef | null>(null)
  if (!child) return <Navigate to={R.map} replace />

  const rec = recommend(child, map, now)[0]
  const current = hadith(nextHadith(map, child.plan))
  const open = (g: GameDef) => {
    if (g.id === 'world') return nav(R.worldChallenge(worldOf(current.number).id))
    if (g.id === 'family') return nav(R.familyChallenge)
    if (g.needs === 'none') return nav(R.game(g.id))
    setPick(g)
  }
  let k = 0

  return (
    <Screen title="تحدياتي" subtitle="ألعاب تثبّت الحفظ وتفتح المعنى">
      {rec && (
        <button onClick={() => nav(rec.to)} className="relative mt-1 flex w-full items-center gap-3 overflow-hidden rounded-3xl bg-forest p-4 text-start text-cream shadow-soft transition active:scale-[0.985]">
          <Guide mood="wave" size={72} className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-xs font-semibold text-sun"><Sparkles size={13} aria-hidden /> مقترح لك اليوم</span>
            <span className="mt-0.5 block font-display text-lg font-extrabold leading-snug">{rec.title}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-cream/75">{rec.reason}</span>
          </span>
          <ChevronLeft size={20} className="shrink-0 text-sun" aria-hidden />
        </button>
      )}

      {GROUPS.map((group) => {
        const games = GAMES.filter((g) => g.group === group.id)
        return (
          <section key={group.id}>
            <SectionTitle hint={group.hint}>{group.label}</SectionTitle>
            <div className="grid grid-cols-2 gap-3">
              {games.map((g) => <GameCard key={g.id} g={g} i={k++} onOpen={() => open(g)} />)}
            </div>
          </section>
        )
      })}
      <p className="mt-6 px-2 text-center text-xs leading-relaxed text-ink-soft">
        لا وقت يطاردك ولا محاولات تنتهي. {ageBand(child.age) === '6-8' ? 'العب مع أحد والديك إن أحببت.' : `محطتك الحالية: الحديث ${ar(current.number)}.`}
      </p>

      <Sheet open={!!pick} onClose={() => setPick(null)} title={pick ? `${pick.name} · اختر حديثًا` : ''} tall>
        {pick && <HadithPicker game={pick} onPick={(n) => { const g = pick; setPick(null); nav(R.game(g.id, n)) }} />}
      </Sheet>
    </Screen>
  )
}
