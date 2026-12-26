import { pageResult } from "@/lib/search-params"

/** The API refuses anything larger. */
const PAGE_SIZE = 100

/**
 * Every row of a paginated list, for figures that are wrong when they are
 * computed from the first page only. Throws past `maxPages` rather than
 * returning part of the list, which would read as the whole.
 */
export async function allPages<T>(
  load: (page: { limit: number; offset: number }) => Promise<unknown>,
  maxPages = 50
): Promise<T[]> {
  const rows: T[] = []
  for (let page = 0; page < maxPages; page++) {
    const { results, total } = pageResult<T>(
      await load({ limit: PAGE_SIZE, offset: page * PAGE_SIZE })
    )
    rows.push(...results)
    if (results.length === 0 || rows.length >= total) return rows
  }
  throw new Error(`The list has more than ${maxPages} pages`)
}
