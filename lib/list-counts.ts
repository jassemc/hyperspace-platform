import type { ListCountsDto } from "@/lib/service/HsService"

/** The number on one tab of a list; undefined, not 0, when the counts could not be loaded. */
export function countOf<Tab extends string>(counts: Pick<ListCountsDto, "counts"> | null | undefined, tab: Tab): number | undefined {
  return counts?.counts.find(({ key }) => key === tab)?.count
}
