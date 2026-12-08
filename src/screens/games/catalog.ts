import { Brain, CornerDownLeft, Trophy, Ear, Flag, Globe, Lightbulb, Link2, ListOrdered, Package, PencilLine, Signpost, UserRound, Users, Waypoints, type LucideIcon } from 'lucide-react'

export type GameId = 'quiz' | 'arrange' | 'missing' | 'listen' | 'complete' | 'narrator' | 'meaning' | 'whatdo' | 'match' | 'memory' | 'wordbox' | 'meaningmap' | 'station' | 'world' | 'family'
export type GameGroup = 'memorize' | 'understand' | 'apply' | 'big' | 'family'

export interface GameDef {
  id: GameId
  no: number
  name: string
  blurb: string
  icon: LucideIcon
  group: GameGroup
  /** any: works on every hadith · lesson: needs a reviewed lesson · none: no hadith to choose */
  needs: 'any' | 'lesson' | 'none'
  tint: string
  ink: string
}

export const GROUPS: { id: GameGroup; label: string; hint: string }[] = [
  { id: 'memorize', label: 'الحفظ', hint: 'ألعاب من نص الحديث نفسه' },
  { id: 'understand', label: 'الفهم', hint: 'المعاني والكلمات' },
  { id: 'apply', label: 'التطبيق', hint: 'مواقف من يومي' },
  { id: 'big', label: 'التحديات الكبرى', hint: 'محطة كاملة أو عالم كامل' },
  { id: 'family', label: 'العائلة', hint: 'نلعب معًا لا ضد بعضنا' },
]

export const GAMES: GameDef[] = [
  { id: 'quiz', no: 0, name: 'مسابقة المعاني', blurb: 'استمع للحديث ثم اجمع النجوم', icon: Trophy, group: 'understand', needs: 'any', tint: '#f3c969', ink: '#174c40' },
  { id: 'arrange', no: 1, name: 'رتّب الحديث', blurb: 'أعد المقاطع إلى ترتيبها', icon: ListOrdered, group: 'memorize', needs: 'any', tint: '#dff1ea', ink: '#2b7a65' },
  { id: 'missing', no: 2, name: 'الكلمة المفقودة', blurb: 'أكمل الكلمة الناقصة', icon: PencilLine, group: 'memorize', needs: 'any', tint: '#fdf0cc', ink: '#8a6410' },
  { id: 'listen', no: 3, name: 'استمع واختر', blurb: 'تذكّر العبارة واخترها', icon: Ear, group: 'memorize', needs: 'any', tint: '#d8eefa', ink: '#2f6f93' },
  { id: 'complete', no: 4, name: 'أكمل الحديث', blurb: 'ما الذي يأتي بعده؟', icon: CornerDownLeft, group: 'memorize', needs: 'any', tint: '#ebe6fa', ink: '#5b4bb0' },
  { id: 'memory', no: 9, name: 'تحدي الذاكرة', blurb: 'سمّع دون أن ترى النص', icon: Brain, group: 'memorize', needs: 'any', tint: '#fde3dc', ink: '#b9523d' },
  { id: 'narrator', no: 5, name: 'من الراوي؟', blurb: 'من روى هذا الحديث؟', icon: UserRound, group: 'memorize', needs: 'none', tint: '#f6ead0', ink: '#174c40' },
  { id: 'meaning', no: 6, name: 'اكتشف المعنى', blurb: 'اختر المعنى الصحيح', icon: Lightbulb, group: 'understand', needs: 'lesson', tint: '#fdf0cc', ink: '#8a6410' },
  { id: 'wordbox', no: 10, name: 'صندوق الكلمات', blurb: 'كلمات جديدة ومعانيها', icon: Package, group: 'understand', needs: 'lesson', tint: '#dff1ea', ink: '#2b7a65' },
  { id: 'meaningmap', no: 11, name: 'خريطة المعاني', blurb: 'صِل المعنى بمثاله', icon: Waypoints, group: 'understand', needs: 'lesson', tint: '#d8eefa', ink: '#2f6f93' },
  { id: 'match', no: 8, name: 'طابق الحديث', blurb: 'كل حديث وقيمته', icon: Link2, group: 'understand', needs: 'none', tint: '#ebe6fa', ink: '#5b4bb0' },
  { id: 'whatdo', no: 7, name: 'ماذا ستفعل؟', blurb: 'قرارات في مواقف يومية', icon: Signpost, group: 'apply', needs: 'lesson', tint: '#fde3dc', ink: '#b9523d' },
  { id: 'station', no: 12, name: 'تحدي المحطة', blurb: 'حفظ وفهم لحديث واحد', icon: Flag, group: 'big', needs: 'any', tint: '#dff1ea', ink: '#2b7a65' },
  { id: 'world', no: 13, name: 'تحدي العالم', blurb: 'مراجعة عالم كامل', icon: Globe, group: 'big', needs: 'none', tint: '#fdf0cc', ink: '#8a6410' },
  { id: 'family', no: 14, name: 'تحدي العائلة', blurb: 'تسميع بالتناوب مع والديك', icon: Users, group: 'family', needs: 'none', tint: '#ebe6fa', ink: '#5b4bb0' },
]
export const gameDef = (id: string | undefined) => GAMES.find((g) => g.id === id) ?? null
export const TEXT_GAMES: GameId[] = ['arrange', 'missing', 'listen', 'complete', 'memory']
