/**
 * «اقرأ لي» — files the recorded sentences into the app.
 *
 *   node tools/speech-audio.mjs            → copies data-src/speech/takes/<id>.mp3 to public/audio/say
 *                                            and writes src/content/generated/speech.json
 *
 * Only sentences that are still in lines.json are published, so a sentence whose wording changed
 * loses its recording (the app then falls back to the device voice until it is recorded again).
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'data-src/speech')
const out = path.join(root, 'public/audio/say')
const lines = JSON.parse(readFileSync(path.join(src, 'lines.json'), 'utf8'))
const voice = existsSync(path.join(src, 'voice.json')) ? JSON.parse(readFileSync(path.join(src, 'voice.json'), 'utf8')) : null
mkdirSync(out, { recursive: true })
for (const f of readdirSync(out)) if (f.endsWith('.mp3')) rmSync(path.join(out, f))
const clips = {}
let bytes = 0
for (const l of lines) {
  const take = path.join(src, 'takes', `${l.id}.mp3`)
  if (!existsSync(take)) continue
  copyFileSync(take, path.join(out, `${l.id}.mp3`))
  bytes += readFileSync(take).length
  clips[l.id] = { file: `${l.id}.mp3` }
}
const n = Object.keys(clips).length
writeFileSync(path.join(root, 'src/content/generated/speech.json'), JSON.stringify({ voice: n ? voice : null, clips }, null, 1))
console.log(`${n}/${lines.length} sentences have a recording · ${(bytes / 1e6).toFixed(1)} MB`)
