import { formatAmount, formatSum, formatTtc } from "@/lib/format"
import type {
  DayPassFiguresDto,
  IncomeDto,
  MembershipMovementDto,
  OpportunityFiguresDto,
  ReceivedMonthDto,
  RunningCostsMonthDto,
} from "@/lib/service/HsService"
import { signed } from "./figures-text"
import { sumIncome, sumReceived } from "./money"
import { NOT_LOADED } from "./now-figures"
import { sumMovement, sumOpportunities, sumPasses } from "./people"
import type { NowFigure } from "./report-card"
import { tabLink, type ReportPeriod, type ReportTab } from "./report-period"
import { sumSpent } from "./running-costs"

/** Null for what could not be loaded. */
export interface PeriodTotals {
  receivedTtc: number | null
  spent: number | null
  incomeHt: number | null
  started: number | null
  ended: number | null
  arrived: number | null
  won: number | null
  passesSold: number | null
}

interface Loaded {
  received: ReceivedMonthDto[] | null
  runningCosts: RunningCostsMonthDto[] | null
  income: Pick<IncomeDto, "months"> | null
  movement: MembershipMovementDto[] | null
  opportunities: Pick<OpportunityFiguresDto, "months"> | null
  dayPasses: Pick<DayPassFiguresDto, "months"> | null
}

export function periodTotals({ received, runningCosts, income, movement, opportunities, dayPasses }: Loaded): PeriodTotals {
  const memberships = movement && sumMovement(movement)
  const requests = opportunities && sumOpportunities(opportunities.months)
  return {
    receivedTtc: received && sumReceived(received),
    spent: runningCosts && sumSpent(runningCosts),
    incomeHt: income && sumIncome(income.months).totalHt,
    started: memberships && memberships.started,
    ended: memberships && memberships.ended,
    arrived: requests && requests.arrived,
    won: requests && requests.won,
    passesSold: dayPasses && sumPasses(dayPasses.months).sold,
  }
}

/** How each figure is written, null when it could not be loaded. The same for both years. */
const FIGURES: { label: string; tab: ReportTab; text: (totals: PeriodTotals) => string | null }[] = [
  { label: "Received", tab: "money", text: ({ receivedTtc }) => (receivedTtc === null ? null : formatTtc(receivedTtc)) },
  { label: "Spent", tab: "running-costs", text: ({ spent }) => (spent === null ? null : formatSum(spent)) },
  { label: "Income HT", tab: "money", text: ({ incomeHt }) => (incomeHt === null ? null : formatSum(incomeHt)) },
  {
    label: "Memberships",
    tab: "people",
    text: ({ started, ended }) => (started === null || ended === null ? null : signed(started - ended)),
  },
  {
    label: "Opportunities",
    tab: "opportunities",
    text: ({ won, arrived }) => (won === null || arrived === null ? null : `${won} won of ${arrived}`),
  },
  { label: "Day passes sold", tab: "people", text: ({ passesSold }) => (passesSold === null ? null : formatAmount(passesSold)) },
]

/** The figures of the period, each with the same months a year before under it. */
export function thisPeriod(
  now: PeriodTotals,
  before: PeriodTotals | null,
  beforeWords: string,
  period: ReportPeriod,
): NowFigure[] {
  const months = period.fromMonth === period.toMonth ? "month" : "months"
  const whole = period.holdsCurrent ? `, whole ${months}` : ""

  return FIGURES.map(({ label, tab, text }) => {
    const value = text(now)
    const earlier = before && text(before)
    const note = earlier === null ? "the period before could not be loaded" : `${earlier} in ${beforeWords}${whole}`
    return { label, ...tabLink(tab, period), ...(value === null ? NOT_LOADED : { value, note }) }
  })
}
