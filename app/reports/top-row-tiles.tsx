import Link from "next/link"
import { moneyPeriods } from "@/app/today/money-periods"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { expenseStats, paymentStats } from "@/lib/cached-stats"
import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import {
  getAnalyticsIncome,
  getAnalyticsMembershipMovement,
  getAnalyticsOpenSpace,
  getAnalyticsOpportunities,
} from "@/lib/service"
import type { IncomeDto, MembershipMovementDto, OpenSpaceDto, OpportunityFiguresDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { topRow } from "./top-row"

const FILLS = ["bg-foreground text-background", "bg-secondary", "bg-tint", "bg-secondary", "bg-tint", "bg-secondary"]

/** This month so far. Money comes from where Today's tiles take it, so both show the same. */
export async function TopRowTiles() {
  const { soFar, before, beforeLabel } = moneyPeriods(businessToday(await primaryTimeZone()))
  const [received, receivedBefore, spent, spentBefore, income, movement, openSpace, opportunities] = await Promise.all([
    paymentStats(soFar.from, soFar.to),
    paymentStats(before.from, before.to),
    expenseStats(soFar.from, soFar.to),
    expenseStats(before.from, before.to),
    loadOrNull("recurring income", getAnalyticsIncome(soFar) as Promise<IncomeDto>),
    // Documented as one row, but it answers with a series.
    loadOrNull(
      "memberships this month",
      getAnalyticsMembershipMovement(soFar) as Promise<unknown> as Promise<MembershipMovementDto[]>,
    ),
    loadOrNull("open space", getAnalyticsOpenSpace({}) as Promise<OpenSpaceDto>),
    loadOrNull("opportunities this month", getAnalyticsOpportunities(soFar) as Promise<OpportunityFiguresDto>),
  ])
  const members = movement?.at(-1)
  const requests = opportunities?.months.at(-1)

  const figures = topRow({
    received: received?.receivedTtc ?? null,
    receivedBefore: receivedBefore?.receivedTtc ?? null,
    spent: spent?.spent ?? null,
    spentBefore: spentBefore?.spent ?? null,
    beforeLabel,
    recurringNowHt: income?.recurringNowHt ?? null,
    active: members?.activeAtEnd ?? null,
    net: members ? members.started - members.ended : null,
    peakShare: openSpace?.peakShareThisMonth ?? null,
    noSeats: openSpace?.seats === 0,
    won: requests?.won ?? null,
    arrived: requests?.arrived ?? null,
  })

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
