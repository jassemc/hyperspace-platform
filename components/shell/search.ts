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
  /** What the search did not cover. */
  note?: string
}

export interface SearchSource {
  label: string
  load: (term: string) => Promise<{ hits: SearchHit[]; note?: string }>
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

/**
 * The API ignores the search text for invoices, so the numbers of the latest
 * ones are matched here. Says so when there are older ones it did not see.
 */
export function foundInvoices<T extends { number: string | null }>(
  { results, total }: { results: T[]; total: number },
  term: string,
): { invoices: T[]; note?: string } {
  const text = term.toLowerCase()
  const invoices = results.filter((invoice) => invoice.number?.toLowerCase().includes(text)).slice(0, 5)
  return total > results.length
    ? { invoices, note: `Only the latest ${results.length} invoices were searched.` }
    : { invoices }
}
