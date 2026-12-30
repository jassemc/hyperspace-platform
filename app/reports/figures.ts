import { cache } from "react"
import { loadOrNull } from "@/lib/auth/load-or-null"
import {
  getAnalyticsIncome,
  getAnalyticsMembershipMovement,
  getAnalyticsOpenSpace,
  getAnalyticsOpportunities,
} from "@/lib/service"
import { lastSixMonths } from "./report-range"
import { reportToday } from "./report-today"

// Read by the top row and by a block further down: each is asked for once a visit.

const sixMonths = async () => lastSixMonths(await reportToday()).range

export const incomeFigures = cache(async () =>
  loadOrNull("recurring and one-off income", getAnalyticsIncome(await sixMonths())),
)

export const movementFigures = cache(async () =>
  loadOrNull("memberships started and ended", getAnalyticsMembershipMovement(await sixMonths())),
)

export const opportunityFigures = cache(async () =>
  loadOrNull("what becomes of opportunities", getAnalyticsOpportunities(await sixMonths())),
)

export const openSpaceFigures = cache(() => loadOrNull("the open space by hour", getAnalyticsOpenSpace({ weeks: 4 })))
