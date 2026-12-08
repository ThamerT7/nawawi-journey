// Compares the two raw source files word by word and prints source A for editorial reading.
import { readFileSync } from 'node:fs'
const raw = new URL('../data-src/raw/', import.meta.url)
const A = JSON.parse(readFileSync(new URL('fawazahmed0-ara-nawawi.json', raw), 'utf8')).hadiths
const B = JSON.parse(readFileSync(new URL('hadith-json-nawawi40.json', raw), 'utf8')).hadiths
const norm = (s) => s.replace(/\s+/g, ' ').trim()
const words = (s) => norm(s.replace(/\[[^\]]*\]/g, ' ').replace(/[".,:؛،«»()\-–—!?؟*]/g, ' ')).split(' ').filter(Boolean)
function diff(a, b) { // LCS-based word diff, returns words only in a / only in b
  const m = a.length, n = b.length, dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1))
  for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const onlyA = [], onlyB = []; let i = 0, j = 0
  while (i < m && j < n) { if (a[i] === b[j]) { i++; j++ } else if (dp[i + 1][j] >= dp[i][j + 1]) onlyA.push(a[i++]); else onlyB.push(b[j++]) }
  while (i < m) onlyA.push(a[i++]); while (j < n) onlyB.push(b[j++])
  return { onlyA, onlyB }
}
const mode = process.argv[2] || 'text'
for (let n = 1; n <= 42; n++) {
  const a = A.find((h) => h.hadithnumber === n), b = B.find((h) => h.idInBook === n)
  const d = diff(words(a.text), words(b.arabic))
  if (mode === 'diff') console.log(n, 'wordsA', words(a.text).length, 'onlyA:', d.onlyA.join(' ') || '-', '| onlyB:', d.onlyB.join(' ') || '-')
  else console.log(`\n### ${n} (${words(a.text).length}w)\n${norm(a.text)}`)
}
