import { useEffect } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import { MotionConfig, MotionGlobalConfig } from 'framer-motion'
import { useStore } from '@/store'
import { Logo } from '@/art/Logo'
import { Welcome, Onboarding, AgreementScreen } from '@/screens/onboarding'
import { ChildLayout, MapScreen, WorldScreen, LibraryScreen, TodayScreen } from '@/screens/child'
import { HadithHub, StepScreen, HadithDone } from '@/screens/lesson'
import { GamesHub, GameScreen, WorldChallenge, FamilyChallenge } from '@/screens/games'
import { ReviewHome, ReviewRun, LifelongScreen } from '@/screens/review'
import { TreasuresScreen, RewardScreen, GrandPrizeScreen, GraduationScreen, CertificateScreen } from '@/screens/rewards'
import { ParentGate, ParentArea } from '@/screens/parent'
import { MeaningsContest } from '@/screens/quiz'

function Boot() {
  const welcomed = useStore((s) => s.parent.welcomed)
  const hasChild = useStore((s) => s.children.length > 0)
  return <Navigate to={!welcomed ? '/welcome' : hasChild ? '/app/map' : '/onboarding'} replace />
}

/**
 * Applies family-level display settings to the document.
 * Reduced motion switches every animation off, CSS and scripted alike. `?still` in the URL does the
 * same for one visit, which also keeps screenshots and automated checks deterministic.
 */
function useDisplaySettings() {
  const scale = useStore((s) => s.settings.textScale)
  const reduce = useStore((s) => s.settings.reduceMotion) || window.location.search.includes('still')
  MotionGlobalConfig.skipAnimations = reduce
  useEffect(() => { document.documentElement.style.setProperty('--scale', String(scale)) }, [scale])
  useEffect(() => { document.documentElement.classList.toggle('reduce-motion', reduce) }, [reduce])
  return reduce
}

/** How deep a screen sits: going deeper slides one way, coming back slides the other. */
const depth = (p: string) => (p === '/' || p.startsWith('/welcome') ? 0 : p.startsWith('/app') ? 1 : p.split('/').filter(Boolean).length + 1)
let lastDepth = 0

function Frame({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const type = useNavigationType()
  // the five tabs share one shell, so the tab bar stays put while its page changes
  const key = pathname.startsWith('/app/') ? '/app' : pathname.split('/').slice(0, 3).join('/')
  const d = depth(pathname)
  const back = type === 'POP' || d < lastDepth
  useEffect(() => { lastDepth = d }, [d])
  return (
    <div className="relative grid h-full w-full place-items-center overflow-hidden bg-forest-deep">
      {/* desktop backdrop */}
      <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'radial-gradient(#fff8e9 1.5px, transparent 1.5px)', backgroundSize: '26px 26px' }} />
        <div className="absolute -right-24 top-10 size-96 rounded-full bg-emerald/25 blur-3xl" />
        <div className="absolute -left-24 bottom-0 size-96 rounded-full bg-sun/15 blur-3xl" />
      </div>
      <aside className="no-print absolute right-[calc(50%+250px)] top-1/2 hidden w-64 -translate-y-1/2 text-cream xl:block">
        <Logo size={150} onDark />
        <p className="mt-4 font-display text-3xl font-extrabold leading-tight">طريق الأربعين النووية</p>
        <p className="mt-2 text-cream/75">رحلة صغيرة، أثر يدوم العمر.</p>
        <p className="mt-6 text-sm leading-relaxed text-cream/60">نموذج تفاعلي يعمل على هذا الجهاز فقط. نصوص الأحاديث مطابقة آليًا لمصدرين رقميين، والمحتوى التعليمي تجريبي بانتظار المراجعة العلمية.</p>
      </aside>
      <div id="frame" key="frame" className="print-area relative h-full w-full overflow-hidden bg-cream sm:h-[min(calc(100dvh-2rem),900px)] sm:w-[430px] sm:rounded-[2.75rem] sm:shadow-[0_0_0_10px_#0a2a23,0_40px_80px_-20px_rgba(0,0,0,.6)]">
        <div key={key} className={back ? 'page page-back h-full' : 'page page-fwd h-full'}>{children}</div>
        <div id="overlay-root" className="pointer-events-none absolute inset-0 z-50" />
      </div>
    </div>
  )
}

export function App() {
  const reduce = useDisplaySettings()
  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'user'}>
      <HashRouter>
        <Frame>
          <Routes>
            <Route path="/" element={<Boot />} />
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/agreement" element={<AgreementScreen />} />
            <Route path="/app" element={<ChildLayout />}>
              <Route index element={<Navigate to="map" replace />} />
              <Route path="map" element={<MapScreen />} />
              <Route path="library" element={<LibraryScreen />} />
              <Route path="games" element={<GamesHub />} />
              <Route path="review" element={<ReviewHome />} />
              <Route path="treasures" element={<TreasuresScreen />} />
            </Route>
            <Route path="/today" element={<TodayScreen />} />
            <Route path="/world/:id" element={<WorldScreen />} />
            <Route path="/world/:id/challenge" element={<WorldChallenge />} />
            <Route path="/hadith/:n" element={<HadithHub />} />
            <Route path="/hadith/:n/done" element={<HadithDone />} />
            <Route path="/hadith/:n/:step" element={<StepScreen />} />
            <Route path="/game/:id" element={<GameScreen />} />
            <Route path="/family-challenge" element={<FamilyChallenge />} />
            <Route path="/quiz/:n" element={<MeaningsContest />} />
            <Route path="/review/run" element={<ReviewRun />} />
            <Route path="/lifelong" element={<LifelongScreen />} />
            <Route path="/reward/:id" element={<RewardScreen />} />
            <Route path="/grand-prize" element={<GrandPrizeScreen />} />
            <Route path="/graduation" element={<GraduationScreen />} />
            <Route path="/certificate" element={<CertificateScreen />} />
            <Route path="/parent/gate" element={<ParentGate />} />
            <Route path="/parent/*" element={<ParentArea />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Frame>
      </HashRouter>
    </MotionConfig>
  )
}
