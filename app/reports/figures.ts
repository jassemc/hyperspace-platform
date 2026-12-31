import { cache } from "react"
import { loadOrNull } from "@/lib/auth/load-or-null"
import {
  getAnalyticsCollection,
  getAnalyticsDayPasses,
  getAnalyticsExpenses,
  getAnalyticsIncome,
  getAnalyticsMembershipMovement,
  getAnalyticsMemberships,
  getAnalyticsOccupancy,
  getAnalyticsOpenSpace,
  getAnalyticsOpportunities,
  getAnalyticsQuietMembers,
  getAnalyticsReceived,
  getAnalyticsRevenue,
  getAnalyticsRunningCosts,
} from "@/lib/service"
import type { CollectionDto, DayPassFiguresDto, MembershipAnalyticsDto, QuietMembersDto } from "@/lib/service/HsService"
import { QUIET_DAYS } from "./people"

// Read by more than one block: each is asked for once a visit and period.
// The two dates stay apart, because `cache` compares an object by identity.

export const receivedFigures = cache((from: string, to: string) =>
  loadOrNull("money received by month", getAnalyticsReceived({ from, to })),
)

export const incomeFigures = cache((from: string, to: string) =>
  loadOrNull("recurring and one-off income", getAnalyticsIncome({ from, to })),
)

export const incomeByPlanFigures = cache((from: string, to: string) =>
  loadOrNull("income by source", getAnalyticsRevenue({ from, to, groupBy: "plan" })),
)

export const chargesByMonthFigures = cache((from: string, to: string) =>
  loadOrNull("charges by month", getAnalyticsRevenue({ from, to, groupBy: "month" })),
)

export const collectionFigures = cache((from: string, to: string) =>
  loadOrNull("getting paid", getAnalyticsCollection({ from, to }) as Promise<CollectionDto>),
)

export const runningCostFigures = cache((from: string, to: string) =>
  loadOrNull("running costs", getAnalyticsRunningCosts({ from, to })),
)

export const expenseFigures = cache((from: string, to: string) =>
  loadOrNull("expenses by category", getAnalyticsExpenses({ from, to })),
)

export const movementFigures = cache((from: string, to: string) =>
  loadOrNull("memberships started and ended", getAnalyticsMembershipMovement({ from, to })),
)

/** As of today, so it takes no period. */
export const membershipFigures = cache(() =>
  loadOrNull("membership figures", getAnalyticsMemberships({ expiringWithinDays: 30 }) as Promise<MembershipAnalyticsDto>),
)

/** As of today, so it takes no period. */
export const quietMemberFigures = cache(() =>
  loadOrNull("quiet members", getAnalyticsQuietMembers({ days: QUIET_DAYS }) as Promise<QuietMembersDto>),
)

export const dayPassFigures = cache((from: string, to: string) =>
  loadOrNull("day passes by month", getAnalyticsDayPasses({ from, to }) as Promise<DayPassFiguresDto>),
)

export const opportunityFigures = cache((from: string, to: string) =>
  loadOrNull("what becomes of opportunities", getAnalyticsOpportunities({ from, to })),
)

/** The API's days are UTC ones, and so are the two ends asked for. */
export const occupancyFigures = cache((from: string, to: string) =>
  loadOrNull("occupancy", getAnalyticsOccupancy({ from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z`, granularity: "day" })),
)

export const openSpaceFigures = cache((from: string, to: string) =>
  loadOrNull("the open space by hour", getAnalyticsOpenSpace({ from, to })),
)
