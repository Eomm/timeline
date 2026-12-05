/** A problem found in a timeline file: where (a JSON path such as `events[3].date`) and what. */
export interface Issue {
  path: string
  message: string
}

/** `["events", 3, "date"]` → `events[3].date` */
export function formatPath(path: readonly (string | number)[]): string {
  return path.reduce<string>((out, key) => (typeof key === 'number' ? `${out}[${key}]` : out ? `${out}.${key}` : key), '')
}

export const formatIssue = ({ path, message }: Issue) => (path ? `${path}: ${message}` : message)
