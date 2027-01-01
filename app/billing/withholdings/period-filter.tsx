"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import type { DateRange } from "@/app/reports/report-range"
import { DateRangeFilter } from "@/components/pickers/date-range-filter"
import { toDays, toInstants } from "@/components/pickers/range-filter"
import { Button } from "@/components/ui/button"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import type { NamedPeriod } from "./period"

const URL = "/billing/withholdings"
const urlOf = ({ from, to }: DateRange) => `${URL}?${new URLSearchParams({ from, to })}`

/** The API counts days in Tunis, wherever the reader is. */
export function PeriodFilter({ period, named }: Readonly<{ period: DateRange; named: NamedPeriod[] }>) {
  const router = useRouter()
  const { fromIso, toIso } = toInstants(period, DEFAULT_TIMEZONE)
  return (
    <div className="flex flex-wrap items-end gap-3 px-4 pb-6">
      <div className="w-full sm:w-80">
        <DateRangeFilter
          label="Period"
          fromValue={fromIso}
          toValue={toIso}
          timeZone={DEFAULT_TIMEZONE}
          onChange={(value) => {
            const { from, to } = toDays(value.fromIso, value.toIso, DEFAULT_TIMEZONE)
            router.replace(from && to ? urlOf({ from, to }) : URL)
          }}
        />
      </div>
      <nav aria-label="Common periods" className="flex flex-wrap gap-2">
        {named.map(({ label, ...range }) => {
          const current = range.from === period.from && range.to === period.to
          return (
            <Button key={label} asChild size="touch" variant={current ? "secondary" : "outline"}>
              <Link href={urlOf(range)} prefetch={false} aria-current={current ? "true" : undefined}>{label}</Link>
            </Button>
          )
        })}
      </nav>
    </div>
  )
}
