import Link from "next/link"
import { moneyPeriods } from "@/app/today/money-periods"
import { expenseStats, paymentStats } from "@/lib/cached-stats"
import { cn } from "@/lib/utils"
import { incomeFigures, movementFigures, openSpaceFigures, opportunityFigures } from "./figures"
import type { ReportPeriod } from "./report-period"
import { lastDays, lastSixMonths } from "./report-range"
import { reportToday } from "./report-today"
import { monthSoFar, topRow } from "./top-row"

const FILLS = ["bg-foreground text-background", "bg-secondary", "bg-tint", "bg-secondary", "bg-tint", "bg-secondary"]

/** This month so far. Money comes from where Today's tiles take it, so both show the same. */
export async function TopRowTiles({ period }: Readonly<{ period: ReportPeriod }>) {
  const today = await reportToday()
  const { soFar, before, beforeLabel } = moneyPeriods(today)
  const { range } = lastSixMonths(today)
  const fourWeeks = lastDays(today, 28)
  const [received, receivedBefore, spent, spentBefore, income, movement, openSpace, opportunities] = await Promise.all([
    paymentStats(soFar.from, soFar.to),
    paymentStats(before.from, before.to),
    expenseStats(soFar.from, soFar.to),
    expenseStats(before.from, before.to),
    incomeFigures(range.from, range.to),
    movementFigures(range.from, range.to),
    openSpaceFigures(fourWeeks.from, fourWeeks.to),
    opportunityFigures(range.from, range.to),
  ])

  const figures = topRow(
    {
      received: received?.receivedTtc ?? null,
      receivedBefore: receivedBefore?.receivedTtc ?? null,
      spent: spent?.spent ?? null,
      spentBefore: spentBefore?.spent ?? null,
      beforeLabel,
      ...monthSoFar({ income, movement, opportunities, openSpace }),
    },
    period,
  )

  return (
    <ul className="grid grid-cols-2 gap-0.75 overflow-hidden rounded-lg sm:grid-cols-3 min-[68.75rem]:grid-cols-6">
      {figures.map(({ label, value, note, href }, index) => (
        <li key={label} className={cn("min-w-0", FILLS[index])}>
          <Link
            href={href}
            prefetch={false}
            className="group block h-full px-4 py-4 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-current"
          >
            <span className="block font-semibold group-hover:underline">{label}</span>
            <span className="block py-0.5 text-[1.375rem] leading-tight font-extrabold tracking-tight wrap-anywhere tabular-nums">
              {value}
            </span>
            <span className="block text-sm">{note}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
