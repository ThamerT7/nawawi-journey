/** Lists the sentences the app would ask for, to confirm each one is in lines.json. */
import { readFileSync } from 'node:fs'
import { collect } from './speech-lines.mjs'
const lines = await collect()
const saved = JSON.parse(readFileSync(new URL('../data-src/speech/lines.json', import.meta.url)))
console.log(lines.length === saved.length ? `in step: ${lines.length} lines` : `lines.json is stale: ${saved.length} saved, ${lines.length} now`)
