import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { AgeBand } from '@/domain/types'
import { HADITHS, audioTrack, hadith as getHadith, scopeSegments, worldOf, type Hadith } from '@/content'
import { get, isStarted, nextHadith } from '@/engines/progress'
import { useActiveChild, useProgressMap, useStore } from '@/store'
import { Button, Notice, Screen, Tag } from '@/ui/kit'
import { Words } from '@/ui/hadith'
import { ageBand, ar, cn } from '@/lib/util'
import { R } from '@/routes'
import { ArrangeGame, GameSummary, MatchPairs, QuizRunner, RecallCards, scoreOf, type GameResult, type RecallCard } from './engines'
import { arrangePieces, bandConfig, completeRounds, fromQuestions, hadithValuePairs, listenRounds, meaningPairs, missingRounds, narratorRounds, vocabPairs, windowOf, type Scope } from './builders'
import { TEXT_GAMES, gameDef, type GameDef, type GameId } from './catalog'
import { HadithPicker } from './HadithPicker'
import { StationChallenge } from './StationChallenge'

const INTRO: Partial<Record<GameId, string>> = {
  arrange: 'اضغط على المقاطع بترتيبها الصحيح.',
  missing: 'اختر الكلمة التي تكمل النص.',
  complete: 'اقرأ المقطع ثم اختر ما يأتي بعده.',
  memory: 'سمّع بصوتك أولًا، ثم اكشف النص وتحقق بنفسك.',
  narrator: 'اقرأ أول الحديث واختر راويه.',
  meaning: 'اختر الجواب الأقرب للمعنى.',
  whatdo: 'مواقف من يومك. أي تصرف تختار؟',
  wordbox: 'صِل كل كلمة بمعناها.',
  meaningmap: 'صِل كل معنى بمثال من الحياة.',
  match: 'صِل كل حديث بما يناسبه.',
}

/** تحدي الذاكرة: one hidden segment per card, with the previous segment as the only cue. */
function memoryCards(h: Hadith, scope: Scope, band: AgeBand, seed: number): RecallCard[] {
  const idx = scopeSegments(h, scope)
  const picked = windowOf(idx, bandConfig(band).recall, seed - 1)
  const big = band === '6-8'
  return picked.map((si) => {
    const pos = idx.indexOf(si)
    const prev = pos > 0 ? h.segments[idx[pos - 1]].text : null
    return {
      id: `mem-${h.number}-${si}`,
      segment: si,
      title: `المقطع ${ar(pos + 1)} من ${ar(idx.length)}`,
      cue: (
        <div className="space-y-2">
          {prev ? (
            <div><p className="text-xs font-semibold text-ink-soft">يأتي بعد:</p><p className="hadith text-lg text-ink-soft" dir="rtl" lang="ar">{prev}</p></div>
          ) : <p className="text-sm font-semibold text-emerald-deep">هذا أول الحديث</p>}
          {big && <div><p className="text-xs font-semibold text-ink-soft">يبدأ بـ:</p><Words text={h.segments[si].text} firstOnly className="text-2xl text-forest" /></div>}
        </div>
      ),
      answer: <p className={cn('hadith font-bold text-forest', big ? 'text-3xl' : 'text-2xl')} dir="rtl" lang="ar">{h.segments[si].text}</p>,
    }
  })
}

/** طابق الحديث: two short matching rounds across the hadiths that have a lesson. */
function MatchGame({ seed, onDone }: { seed: number; onDone: (r: GameResult) => void }) {
  const sets = useMemo(() => hadithValuePairs(HADITHS.filter((h) => h.education)), [])
  const [first, setFirst] = useState<GameResult | null>(null)
  return first === null ? (
    <MatchPairs key={`v${seed}`} pairs={sets.values} aLabel="الحديث" bLabel="قيمة يعلّمنا إياها" seed={seed} onFinish={setFirst} />
  ) : (
    <MatchPairs key={`e${seed}`} pairs={sets.examples} aLabel="الحديث" bLabel="موقف من يومي" seed={seed + 3} finishLabel="إنهاء"
      onFinish={(r) => onDone({ correct: first.correct + r.correct, total: first.total + r.total, errors: [...first.errors, ...r.errors], missedSegments: [] })} />
  )
}

function Play({ game, n, onChoose }: { game: GameDef; n: number | null; onChoose: () => void }) {
  const nav = useNavigate()
  const child = useActiveChild()
  const recordQuiz = useStore((s) => s.recordQuiz)
  const logActivity = useStore((s) => s.logActivity)
  const logSegmentLapse = useStore((s) => s.logSegmentLapse)
  const [seed, setSeed] = useState(1)
  const [result, setResult] = useState<GameResult | null>(null)
  const band = ageBand(child?.age ?? 9)
  const scope: Scope = child?.plan.scope ?? 'main'
  const cfg = bandConfig(band)
  const h = n ? getHadith(n) : null
  const id = game.id
  const isText = TEXT_GAMES.includes(id)
  const needsLesson = game.needs === 'lesson'

  // the narrator game draws on what the child has met so far, topped up from the start of the path
  const narratorPool = useMemo(() => {
    const map = useStore.getState().progress[child?.id ?? ''] ?? {}
    const started = HADITHS.filter((x) => isStarted(get(map, x.number)))
    const pool = [...(h ? [h] : []), ...started, ...HADITHS].filter((x, i, a) => a.findIndex((y) => y.number === x.number) === i)
    return pool.slice(0, cfg.rounds)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, n, seed])

  const rounds = useMemo(() => {
    if (id === 'narrator') return narratorRounds(narratorPool, band, seed)
    if (!h) return []
    if (id === 'missing') return missingRounds(h, scope, band, cfg.rounds, seed)
    if (id === 'complete') return completeRounds(h, scope, band, cfg.rounds, seed)
    if (id === 'listen') return listenRounds(h, scope, band, cfg.rounds, seed)
    if (id === 'meaning') return fromQuestions(h.meaningQuiz, band, seed)
    if (id === 'whatdo') return fromQuestions(h.applyQuiz, band, seed)
    return []
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, n, band, scope, seed, narratorPool])
  const arrange = useMemo(() => (id === 'arrange' && h ? arrangePieces(h, scope, band, seed) : null), [id, h, scope, band, seed])
  const cards = useMemo(() => (id === 'memory' && h ? memoryCards(h, scope, band, seed) : []), [id, h, scope, band, seed])

  const finish = (r: GameResult) => {
    if (isText && n) {
      logActivity('game', n, id, scoreOf(r))
      r.missedSegments.forEach((seg) => logSegmentLapse(n, seg))
    } else if (id === 'narrator') logActivity('game', undefined, 'narrator', scoreOf(r))
    else if (id === 'whatdo' && n) recordQuiz(n, 'application', r.correct, r.total)
    else if (id === 'match') {
      // counts toward understanding only when the child chose a lesson hadith to play it on
      if (n && h && (h.education || h.meaningQuiz.length)) recordQuiz(n, 'understanding', r.correct, r.total, r.errors)
      else logActivity('game', undefined, 'match', scoreOf(r))
    } else if (n) recordQuiz(n, 'understanding', r.correct, r.total, r.errors)
    setResult(r)
  }

  let body: React.ReactNode = null
  if (id === 'station' && n) body = <StationChallenge hadith={n} onDone={() => nav(-1)} />
  else if (needsLesson && h && !h.education && !((id === 'meaning' && h.meaningQuiz.length) || (id === 'whatdo' && h.applyQuiz.length))) {
    body = (
      <div className="space-y-3">
        <Notice kind="placeholder" title="محتوى هذا الحديث قيد الإعداد">ألعاب المعنى تعتمد على شرح يراجعه مختصون، وشرح «{h.title}» لم يكتمل بعد. جرّب ألعاب الحفظ لهذا الحديث، أو اختر حديثًا له درس.</Notice>
        <Button block tone="sun" onClick={onChoose}>اختر حديثًا آخر</Button>
      </div>
    )
  } else if (result) {
    const focus = isText && n && result.missedSegments.length ? result.missedSegments[0] : null
    body = (
      <GameSummary
        result={result}
        lines={focus !== null ? [{ label: 'مقاطع تحتاج تدريبًا أكثر', value: ar(result.missedSegments.length) }] : []}
        actions={
          <>
            <Button block size="lg" onClick={() => { setSeed((s) => s + 1); setResult(null) }}>العب مرة أخرى</Button>
            {focus !== null && n && <Button block tone="sun" onClick={() => nav(`${R.step(n, 'memorize')}?focus=${focus}`)}>تدرّب على المقطع في مختبر الحفظ</Button>}
            {game.needs !== 'none' && <Button block tone="cream" onClick={onChoose}>اختر حديثًا آخر</Button>}
            <Button block tone="ghost" onClick={() => nav(R.games)}>عودة إلى تحدياتي</Button>
          </>
        }
      />
    )
  } else if (id === 'arrange' && arrange) body = <ArrangeGame key={seed} pieces={arrange.pieces} mode={arrange.mode} seed={seed} big={cfg.big} finishLabel="إنهاء" onFinish={finish} />
  else if (id === 'memory') {
    body = <RecallCards key={seed} cards={cards} onFinish={(ratings) => {
      const missed = cards.filter((c) => ratings[c.id] === 'help')
      finish({ correct: cards.length - missed.length, total: cards.length, errors: [], missedSegments: missed.flatMap((c) => (c.segment === undefined ? [] : [c.segment])) })
    }} />
  } else if (id === 'wordbox' && h) body = <MatchPairs key={seed} pairs={vocabPairs(h, band)} aLabel="الكلمة" bLabel="معناها" seed={seed} hadithA finishLabel="إنهاء" onFinish={finish} />
  else if (id === 'meaningmap' && h) body = <MatchPairs key={seed} pairs={meaningPairs(h)} aLabel="المعنى" bLabel="مثال من يومي" seed={seed} finishLabel="إنهاء" onFinish={finish} />
  else if (id === 'match') body = <MatchGame key={seed} seed={seed} onDone={finish} />
  else if (rounds.length) body = <QuizRunner key={seed} rounds={rounds} big={cfg.big} onFinish={finish} />
  else body = <Notice kind="placeholder" title="لا توجد جولات متاحة الآن">جرّب لعبة أخرى أو حديثًا آخر.</Notice>

  const playing = !result && id !== 'station'
  return (
    <Screen title={game.name} subtitle={h ? `الحديث ${ar(h.number)} · ${h.title}` : game.blurb} back>
      <div className="space-y-4 pt-1">
        {playing && (
          <div className="flex flex-wrap items-center gap-2">
            {isText || id === 'narrator' ? <Tag kind="verified" /> : <Tag kind="demo" />}
            {INTRO[id] && <p className="text-sm font-medium text-ink-soft">{INTRO[id]}</p>}
          </div>
        )}
        {playing && id === 'listen' && n && audioTrack(n, 'hadith').verification === 'unavailable' && (
          <Notice kind="offline" title="لا يوجد تسجيل معتمد لهذا الحديث بعد">
            هذا وضع بديل بلا صوت: تظهر العبارة لحظات ثم تختفي، فتختار ما رأيته. يعمل الاستماع الحقيقي حين تتوفر تسجيلات بشرية معتمدة.
          </Notice>
        )}
        {body}
      </div>
    </Screen>
  )
}

export function GameScreen() {
  const { id } = useParams()
  const [sp, setSp] = useSearchParams()
  const child = useActiveChild()
  const map = useProgressMap()
  const game = gameDef(id)
  if (!child) return <Navigate to={R.map} replace />
  if (!game) return <Navigate to={R.games} replace />
  if (game.id === 'world') return <Navigate to={R.worldChallenge(worldOf(nextHadith(map, child.plan)).id)} replace />
  if (game.id === 'family') return <Navigate to={R.familyChallenge} replace />

  const raw = Number(sp.get('h'))
  const n = Number.isInteger(raw) && raw >= 1 && raw <= HADITHS.length ? raw : null
  const choose = () => setSp({}, { replace: true })
  if (game.needs !== 'none' && n === null) {
    return (
      <Screen title={game.name} subtitle="اختر الحديث الذي تلعب به" back>
        <HadithPicker game={game} onPick={(h) => setSp({ h: String(h) }, { replace: true })} />
      </Screen>
    )
  }
  if (game.id === 'quiz' && n !== null) return <Navigate to={R.quiz(n)} replace />
  return <Play key={`${game.id}-${n ?? 'all'}`} game={game} n={n} onChoose={choose} />
}
