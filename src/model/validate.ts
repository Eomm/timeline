// Schema validation with readable messages, on top of the generated standalone validator.
import type { ErrorObject } from 'ajv'
import { formatPath, type Issue } from './issues.ts'
import type { Timeline } from './timeline.gen.ts'
import validate, { patternDefs } from './validate-timeline.gen.js'

export type Validation = { ok: true; timeline: Timeline } | { ok: false; issues: Issue[] }

/** `/events/3/date` → `events[3].date` */
const pointerPath = (pointer: string) =>
  formatPath(
    pointer
      .split('/')
      .slice(1)
      .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'))
      .map((part) => (/^\d+$/.test(part) ? Number(part) : part)),
  )

const patternMessages: Record<string, string> = {
  id: 'must use lowercase letters, digits and dashes (e.g. "battle-of-caporetto")',
  color: 'must be a hex colour such as "#2d4a7a"',
  timePoint: 'must be a date: "YYYY", "YYYY-MM" or "YYYY-MM-DD" (negative years are BCE)',
  monthDay: 'must be a day of the year: "--MM-DD"',
  link: 'must be an http(s) URL',
}

function message(error: ErrorObject): string {
  const { keyword, params } = error
  switch (keyword) {
    case 'required':
      return `missing "${(params as { missingProperty: string }).missingProperty}"`
    case 'additionalProperties':
      return `unknown property "${(params as { additionalProperty: string }).additionalProperty}" (custom data must start with "x-")`
    case 'oneOf':
      return 'needs either "date" (a moment) or "start" and "end" (a span), not both'
    case 'pattern': {
      const def = patternDefs[(params as { pattern: string }).pattern]
      return patternMessages[def] ?? error.message ?? 'has an invalid format'
    }
    case 'enum':
      return `must be one of ${(params as { allowedValues: unknown[] }).allowedValues.map((v) => JSON.stringify(v)).join(', ')}`
    default:
      return error.message ?? 'is invalid'
  }
}

export function validateTimeline(data: unknown): Validation {
  if (validate(data)) return { ok: true, timeline: data as Timeline }
  const errors = validate.errors ?? []
  // The errors inside a failed oneOf (a missing "date", a forbidden "start"…) only repeat the oneOf one.
  const oneOfPaths = errors.filter((e) => e.keyword === 'oneOf').map((e) => e.schemaPath)
  const issues = errors
    .filter((e) => !oneOfPaths.some((path) => e.schemaPath !== path && e.schemaPath.startsWith(path.replace(/oneOf$/, 'oneOf/'))))
    .filter((e) => e.keyword !== 'not')
    .map((e) => ({ path: pointerPath(e.instancePath), message: message(e) }))
  const unique = new Map(issues.map((issue) => [`${issue.path}|${issue.message}`, issue]))
  return { ok: false, issues: [...unique.values()] }
}
