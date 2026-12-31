import type { DateRange } from "@/app/reports/report-range"
import { isDay } from "@/app/billing/withholdings/period"
import { firstParam } from "@/lib/search-params"

/** The days in the address, both included. Null, for every pass, when there are none or they make no sense. */
export function passDays(params: Record<string, string | string[] | undefined>): DateRange | null {
  const from = firstParam(params.from)
  const to = firstParam(params.to)
  return isDay(from) && isDay(to) && from <= to ? { from, to } : null
}

/** The passes for these days. */
export const passesHref = ({ from, to }: DateRange): string => `/community/passes?${new URLSearchParams({ from, to })}`
