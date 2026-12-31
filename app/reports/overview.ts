import type { Spark } from "@/components/spark"
import { formatAmount, formatSum } from "@/lib/format"
import type {
  DayPassFiguresDto,
  IncomeDto,
  MembershipMovementDto,
  OpportunityFiguresDto,
} from "@/lib/service/HsService"
import { signed } from "./figures-text"
import { sumIncome } from "./money"
import { NOT_LOADED } from "./now-figures"
import { sumMovement, sumOpportunities, sumPasses } from "./people"
import type { NowFigure } from "./report-card"
import { tabLink, type ReportPeriod, type ReportTab } from "./report-period"

/** Null for what could not be loaded. */
export interface PeriodTotals {
  incomeHt: number | null
  started: number | null
  ended: number | null
  arrived: number | null
  won: number | null
  passesSold: number | null
}

interface Loaded {
  income: Pick<IncomeDto, "months"> | null
  movement: MembershipMovementDto[] | null
  opportunities: Pick<OpportunityFiguresDto, "months"> | null
  dayPasses: Pick<DayPassFiguresDto, "months"> | null
}

export function periodTotals({ income, movement, opportunities, dayPasses }: Loaded): PeriodTotals {
  const memberships = movement && sumMovement(movement)
  const requests = opportunities && sumOpportunities(opportunities.months)
  return {
    incomeHt: income && sumIncome(income.months).totalHt,
    started: memberships && memberships.started,
    ended: memberships && memberships.ended,
    arrived: requests && requests.arrived,
    won: requests && requests.won,
    passesSold: dayPasses && sumPasses(dayPasses.months).sold,
  }
}

/** How each figure went over the period, for the small chart under it. Null for what could not be loaded. */
export function periodTrends({ income, movement, opportunities, dayPasses }: Loaded) {
  return {
    income: income && bars(income.months.map(({ recurringHt, oneOffHt }) => recurringHt + oneOffHt)),
    memberships: movement && ({ kind: "line", values: movement.map(({ activeAtEnd }) => activeAtEnd) } satisfies Spark),
    opportunities: opportunities && bars(opportunities.months.map(({ arrived }) => arrived)),
    passes: dayPasses && bars(dayPasses.months.map(({ sold }) => sold)),
  }
}

const bars = (values: number[]): Spark => ({ kind: "bars", values })

/** By how much a figure changed, as a fraction. Nothing when there is no earlier figure to hold it against. */
export function changeFrom(before: number | null | undefined, now: number | null): number | undefined {
  if (!before || before < 0 || now === null) return undefined
  const change = (now - before) / before
  return Math.round(change * 100) === 0 ? undefined : change
}

interface PeriodFigure {
  label: string
  tab: ReportTab
  trend: keyof ReturnType<typeof periodTrends>
  /** How it is written, null when it could not be loaded. */
  text: (totals: PeriodTotals) => string | null
  /** What the change is worked out from; none for a figure that is itself a change or a share. */
  amount?: (totals: PeriodTotals) => number | null
}

const FIGURES: PeriodFigure[] = [
  {
    label: "Income HT",
    tab: "money",
    trend: "income",
    text: ({ incomeHt }) => (incomeHt === null ? null : formatSum(incomeHt)),
    amount: ({ incomeHt }) => incomeHt,
  },
  {
    label: "Memberships",
    tab: "people",
    trend: "memberships",
    text: ({ started, ended }) => (started === null || ended === null ? null : signed(started - ended)),
  },
  {
    label: "Opportunities",
    tab: "opportunities",
    trend: "opportunities",
    text: ({ won, arrived }) => (won === null || arrived === null ? null : `${won} won of ${arrived}`),
  },
  {
    label: "Day passes sold",
    tab: "people",
    trend: "passes",
    text: ({ passesSold }) => (passesSold === null ? null : formatAmount(passesSold)),
    amount: ({ passesSold }) => passesSold,
  },
]

/** The figures of the period, each with its trend and how it changed since the period before. */
export function thisPeriod(
  now: PeriodTotals,
  before: PeriodTotals | null,
  trends: ReturnType<typeof periodTrends>,
  period: ReportPeriod,
): NowFigure[] {
  return FIGURES.map(({ label, tab, trend, text, amount }) => {
    const value = text(now)
    const link = tabLink(tab, period)
    if (value === null) return { label, ...link, ...NOT_LOADED }
    const change = amount && changeFrom(before && amount(before), amount(now))
    return { label, ...link, value, change, spark: trends[trend] ?? undefined }
  })
}
