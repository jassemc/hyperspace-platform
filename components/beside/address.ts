/** The current address with another record open under `param`, or with none. */
export function withRecord(params: URLSearchParams, param: string, id: string | null, tab?: string): string {
  const next = new URLSearchParams(params)
  if (id) next.set(param, id)
  else next.delete(param)
  // A change to the rows must not swap the list under the open record.
  if (tab && !next.has("status")) next.set("status", tab)
  return `?${next.toString()}`
}
