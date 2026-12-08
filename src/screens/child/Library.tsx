import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, Heart, Search, Volume2, VolumeX } from 'lucide-react'
import { DIFFICULTY_LABEL, HADITHS, THEMES, hasAudio } from '@/content'
import type { HadithStatus, ThemeId } from '@/domain/types'
import { useActiveChild, useNow, useProgressMap, useStore } from '@/store'
import { get, isMemorized, isUnderstood, statusOf } from '@/engines/progress'
import { R } from '@/routes'
import { ar, cn, plainAr } from '@/lib/util'
import { DimRow, StatusBadge } from '@/ui/hadith'
import { HadithIcon } from '@/ui/HadithIcon'
import { Chip, Empty, Screen, Tag } from '@/ui/kit'
import { Guide } from '@/art/Guide'

type Filter = 'all' | 'memorized' | 'memorizing' | 'understood' | 'review' | 'new' | 'fav'
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'جميع الأحاديث' }, { id: 'memorized', label: 'محفوظ' }, { id: 'memorizing', label: 'قيد الحفظ' }, { id: 'understood', label: 'تم الفهم' },
  { id: 'review', label: 'يحتاج إلى مراجعة' }, { id: 'new', label: 'لم أبدأ بعد' }, { id: 'fav', label: 'المفضلة' },
]

/** «محطاتي» — the searchable library of all 42 hadiths. */
export function LibraryScreen() {
  const nav = useNavigate()
  const child = useActiveChild()!
  const map = useProgressMap()
  const now = useNow()
  const toggleFavorite = useStore((s) => s.toggleFavorite)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [theme, setTheme] = useState<ThemeId | null>(null)

  const rows = useMemo(() => {
    const needle = plainAr(q)
    return HADITHS.filter((h) => {
      const p = get(map, h.number)
      const st: HadithStatus = statusOf(p, child.plan, h, now)
      if (filter === 'memorized' && !isMemorized(p)) return false
      if (filter === 'memorizing' && !(st === 'memorizing' || st === 'learning')) return false
      if (filter === 'understood' && !isUnderstood(p)) return false
      if (filter === 'review' && st !== 'needs-review') return false
      if (filter === 'new' && st !== 'not-started') return false
      if (filter === 'fav' && !p.favorite) return false
      if (theme && !h.themes.includes(theme)) return false
      if (needle && !(plainAr(h.title).includes(needle) || plainAr(h.narrator).includes(needle) || plainAr(h.matn).includes(needle) || String(h.number) === q.trim() || ar(h.number) === q.trim())) return false
      return true
    })
  }, [q, filter, theme, map, child.plan, now])

  return (
    <Screen
      title="محطاتي"
      subtitle="الأربعون النووية · ٤٢ حديثًا"
      header={
        <div className="shrink-0 space-y-2 px-4 pb-2">
          <label className="relative block">
            <Search size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالعنوان أو الراوي أو كلمة من الحديث" aria-label="بحث في الأحاديث" className="min-h-12 w-full rounded-2xl border-2 border-cream-deep bg-paper pl-4 pr-11 text-base outline-none focus:border-emerald" />
          </label>
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 no-scrollbar" role="group" aria-label="تصفية حسب الحالة">
            {FILTERS.map((f) => <Chip key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</Chip>)}
          </div>
          <div className="-mx-4 flex items-center gap-1.5 overflow-x-auto px-4 no-scrollbar" role="group" aria-label="استكشاف حسب الموضوع">
            {(Object.keys(THEMES) as ThemeId[]).map((t) => (
              <button key={t} onClick={() => setTheme(theme === t ? null : t)} aria-pressed={theme === t} className={cn('flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-xs font-semibold transition', theme === t ? 'border-forest bg-forest text-cream' : 'border-cream-deep bg-paper text-forest')}>
                <span className="size-2.5 rounded-full" style={{ background: THEMES[t].color }} />{THEMES[t].label}
              </button>
            ))}
          </div>
          {theme && <Tag kind="demo">تصنيف الموضوعات تجريبي بانتظار المراجعة العلمية</Tag>}
        </div>
      }
    >
      {rows.length === 0 ? (
        <Empty title="لا توجد أحاديث بهذه التصفية" art={<Guide mood="think" size={90} />}>جرّب كلمة أخرى أو اختر «جميع الأحاديث».</Empty>
      ) : (
        <ul className="grid grid-cols-1 gap-2.5 pt-1">
          {rows.map((h) => {
            const p = get(map, h.number)
            return (
              <li key={h.number} className="relative">
                <button onClick={() => nav(R.hadith(h.number))} className="flex w-full items-stretch gap-3 rounded-3xl bg-paper p-3 text-start shadow-card transition active:scale-[0.99]">
                  <span className="relative grid w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-b from-mint to-cream text-forest">
                    <HadithIcon name={h.icon} size={26} />
                    <span className="absolute -top-1.5 right-1/2 translate-x-1/2 rounded-full bg-forest px-2 font-display text-xs font-extrabold leading-5 text-sun">{ar(h.number)}</span>
                  </span>
                  <span className="min-w-0 flex-1 py-0.5">
                    <span className="block truncate pl-9 font-display text-[1.05rem] font-extrabold leading-snug text-forest">{h.title}</span>
                    <span className="block truncate text-xs text-ink-soft">عن {h.narrator}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge status={statusOf(p, child.plan, h, now)} />
                      <span className="inline-flex items-center gap-1 text-[0.68rem] font-medium text-ink-soft"><Clock size={11} />{ar(h.minutes)} د · {DIFFICULTY_LABEL[h.difficulty]}</span>
                      {hasAudio(h.number)
                        ? <span className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-emerald-deep"><Volume2 size={11} />صوت متاح</span>
                        : <span className="inline-flex items-center gap-1 text-[0.68rem] font-medium text-ink-soft" title="لا يوجد تسجيل صوتي بعد"><VolumeX size={11} />الصوت قيد الإعداد</span>}
                    </span>
                    <DimRow p={p} h={h} now={now} size={22} className="mt-2" />
                  </span>
                </button>
                <button onClick={() => toggleFavorite(h.number)} aria-pressed={p.favorite} aria-label={p.favorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'} className="absolute left-2 top-2 grid size-11 place-items-center rounded-full text-coral active:scale-90">
                  <Heart size={20} fill={p.favorite ? 'currentColor' : 'none'} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Screen>
  )
}
