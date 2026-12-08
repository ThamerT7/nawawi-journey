import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import type { StepId } from '@/domain/types'
import { HADITHS, hadith } from '@/content'
import { STEPS } from '@/engines/progress'
import { useActiveChild } from '@/store'
import { R } from '@/routes'
import { ApplyStep, DiscoverStep, ListenStep, MemorizeStep, PlayStep, StoryStep, UnderstandStep } from './Steps'
import { ReciteStep } from './Recite'

export { HadithHub } from './Hub'
export { HadithDone } from './Done'

/** Routes /hadith/:n/:step to the right step of the eight-step journey. */
export function StepScreen() {
  const { n, step } = useParams()
  const [q] = useSearchParams()
  const child = useActiveChild()
  const num = Number(n)
  if (!child || !(num >= 1 && num <= HADITHS.length) || !STEPS.some((s) => s.id === step)) return <Navigate to={R.map} replace />
  const h = hadith(num)
  const focus = q.get('focus') !== null ? Number(q.get('focus')) : undefined
  const key = `${child.id}-${num}`
  switch (step as StepId) {
    case 'discover': return <DiscoverStep key={key} h={h} child={child} />
    case 'listen': return <ListenStep key={key} h={h} child={child} />
    case 'memorize': return <MemorizeStep key={`${key}-${focus}`} h={h} child={child} focus={focus} />
    case 'understand': return <UnderstandStep key={key} h={h} child={child} />
    case 'story': return <StoryStep key={key} h={h} child={child} />
    case 'play': return <PlayStep key={key} h={h} child={child} />
    case 'apply': return <ApplyStep key={key} h={h} child={child} />
    case 'recite': return <ReciteStep key={key} h={h} child={child} />
  }
}
