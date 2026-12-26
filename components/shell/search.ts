import { loadOrNull } from "@/lib/auth/load-or-null"

export interface SearchHit {
  id: string
  title: string
  detail: string
  /** Where it opens. Absent for a booking, which opens in place. */
  href?: string
}

export interface SearchGroup {
  label: string
  /** Null when this group could not be searched. */
  hits: SearchHit[] | null
}

export interface SearchSource {
  label: string
  load: (term: string) => Promise<{ hits: SearchHit[] }>
}

export const MIN_TERM = 2

export async function runSearch(q: string, sources: SearchSource[]): Promise<SearchGroup[]> {
  const term = q.trim()
  if (term.length < MIN_TERM) return []
  return Promise.all(
    sources.map(async ({ label, load }) => ({
      label,
      ...((await loadOrNull(`search in ${label}`, load(term))) ?? { hits: null }),
    })),
  )
}
