// Writes data-src/vocalization-overrides.json from the decisions below.
// Each decision was read from the printed, fully vocalized edition «متون طالب العلم — المستوى الثاني»
// (تحقيق د. عبد المحسن القاسم), file data-src/raw/alqasim/0200Mutoon.pdf, at the page given.
// Only marks change: the tool refuses any decision that would alter a letter.
import { readFileSync, writeFileSync } from 'node:fs'
import { bare } from './vocalize.mjs'
const root = new URL('../', import.meta.url)
const { hadiths } = JSON.parse(readFileSync(new URL('src/content/generated/hadiths.json', root), 'utf8'))

// [hadith, part, word as it stands (letters only), which occurrence, vocalized form, printed page]
const DECISIONS = [
  [2, 1, 'الشعر،', 1, 'الشَّعَرِ،', 97],
  [4, 1, 'وشقي', 1, 'وَشَقِيٌّ', 101],
  [4, 1, 'سعيد؛', 1, 'سَعِيدٌ؛', 101],
  [6, 1, 'فقد', 1, 'فَقَدِ', 104],
  [11, 1, 'يريبك', 1, 'يَرِيبُكَ', 110],
  [11, 1, 'يريبك.', 1, 'يَرِيبُكَ.', 110],
  [18, 0, 'جندب', 1, 'جُنْدُبِ', 117],
  [19, 1, 'غلام!', 1, 'غُلَامُ!', 118],
  [19, 4, 'يعرفك', 1, 'يَعْرِفْكَ', 119],
  [23, 1, 'الطهور', 1, 'الطُّهُورُ', 123],
  [26, 1, 'خطوة', 1, 'خَطْوَةٍ', 129],
  [27, 1, 'صدرك،', 1, 'صَدْرِكَ،', 130],
  [27, 4, 'فقال:', 2, 'فَقَالَ:', 130],
  [29, 1, 'ويباعدني', 1, 'وَيُبَاعِدُنِي', 134],
  [29, 1, 'تشرك', 1, 'تُشْرِكُ', 134],
  [29, 1, 'وذروة', 1, 'وَذِرْوَةِ', 135],
  [29, 1, 'وذروة', 2, 'وَذِرْوَةُ', 135],
  [29, 1, 'فقلت:', 1, 'فَقُلْتُ:', 135],
  [29, 1, 'قلت:', 2, 'قُلْتُ:', 135],
  [31, 1, 'يحبك', 1, 'يُحِبَّكَ', 137],
  [31, 1, 'يحبك', 2, 'يُحِبَّكَ', 137],
  [33, 1, 'لكن', 1, 'لَكِنِ', 139],
  [33, 1, 'البينة', 1, 'الْبَيِّنَةُ', 139],
  [33, 1, 'واليمين', 1, 'وَالْيَمِينُ', 139],
  [38, 1, 'فقد', 1, 'فَقَدْ', 146],
  // helping vowel before a connecting alef, where the reference had no matching word
  [1, 1, 'أو', 1, 'أَوِ', 95],
  [8, 0, 'عن', 1, 'عَنِ', 106],
  [14, 0, 'عن', 1, 'عَنِ', 113],
  [29, 1, 'من', 1, 'مِنَ', 134],
]
const overrides = DECISIONS.map(([n, part, plain, occ, to, page]) => {
  const words = hadiths[n - 1].parts[part].text.split(' ')
  const hits = words.map((w, i) => (bare(w) === plain ? i : -1)).filter((i) => i >= 0)
  if (hits.length < occ) throw new Error(`hadith ${n} part ${part}: «${plain}» occurrence ${occ} not found (${hits.length} found)`)
  if (bare(to) !== plain) throw new Error(`hadith ${n}: «${to}» does not have the letters of «${plain}»`)
  return { hadith: n, part, word: hits[occ - 1], from: words[hits[occ - 1]], to, source: `متون طالب العلم (القاسم)، ص ${page}` }
})
writeFileSync(new URL('data-src/vocalization-overrides.json', root), JSON.stringify({ note: 'Decisions on words where digital sources disagree or leave a word unvocalized, each read from the printed edition named in source.', overrides }, null, 1))
for (const o of overrides) console.log(`#${o.hadith} ${o.from} → ${o.to}`)
