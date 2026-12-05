// Validates every timelines/<slug>.json: schema and semantic checks.
// Usage: node scripts/check-timelines.ts [timelines-dir]. Exits with 1 when any timeline has errors.
import { join, resolve } from 'node:path'
import { countIssues, formatReport, loadTimelines } from './load-timelines.ts'

const dir = resolve(process.argv[2] ?? join(import.meta.dirname, '..', 'timelines'))
const results = loadTimelines(dir)

console.log(formatReport(results))
if (results.length === 0) console.log(`no timelines found in ${dir}`)
if (countIssues(results, 'errors') > 0) process.exitCode = 1
