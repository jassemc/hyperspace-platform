import { formatHt, formatSum, formatTtc } from "@/lib/format"
import type { IncomeDto, MembershipMovementDto, OpenSpaceDto, OpportunityFiguresDto } from "@/lib/service/HsService"
import { percent, signed } from "./figures-text"
import { reportHref, type ReportPeriod, type ReportTab } from "./report-period"

/** Null for what could not be loaded. */
export interface TopRowInput {
  received: number | null
  receivedBefore: number | null
  spent: number | null
  spentBefore: number | null
  /** Which days of last month the two are held against. */
  beforeLabel: string
  recurringNowHt: number | null
  active: number | null
  /** Memberships started less ended, this month. */
  net: number | null
  /** The fullest hour of this month, as a fraction of the hot desks. */
  peakShare: number | null
  /** No hot desks to fill, so there is no share either. */
  noSeats?: boolean
  won: number | null
  arrived: number | null
}

export interface TopFigure {
  label: string
  value: string
  note: string
  href: string
}

const NOT_LOADED = { value: "–", note: "could not be loaded" }

interface Loaded {
  income: Pick<IncomeDto, "recurringNowHt"> | null
  movement: MembershipMovementDto[] | null
  opportunities: Pick<OpportunityFiguresDto, "months"> | null
  openSpace: Pick<OpenSpaceDto, "seats" | "peakShareThisMonth"> | null
}

/** This month out of the answers the blocks below show whole: the last month of each is the one still running. */
export function monthSoFar({ income, movement, opportunities, openSpace }: Loaded) {
  const members = movement?.at(-1)
  const requests = opportunities?.months.at(-1)
  return {
    recurringNowHt: income?.recurringNowHt ?? null,
    active: members?.activeAtEnd ?? null,
    net: members ? members.started - members.ended : null,
    peakShare: openSpace?.peakShareThisMonth ?? null,
    noSeats: openSpace?.seats === 0,
    won: requests?.won ?? null,
    arrived: requests?.arrived ?? null,
  }
}

/** How this month is going, in six figures. Each opens its tab, on the period already chosen. */
export function topRow(input: TopRowInput, period: Pick<ReportPeriod, "fromMonth" | "toMonth">): TopFigure[] {
  const tab = (name: ReportTab) => reportHref(name, period)
  const { received, spent, recurringNowHt, active, net, peakShare, won, arrived } = input
  const before = (amount: number | null) =>
    amount === null ? "last month could not be loaded" : `${formatSum(amount)} ${input.beforeLabel}`

  return [
    {
      label: "Received",
      href: tab("money"),
      ...(received === null ? NOT_LOADED : { value: formatTtc(received), note: before(input.receivedBefore) }),
    },
    {
      label: "Spent",
      href: tab("running-costs"),
      ...(spent === null ? NOT_LOADED : { value: formatSum(spent), note: before(input.spentBefore) }),
    },
    {
      label: "Recurring income",
      href: tab("money"),
      ...(recurringNowHt === null ? NOT_LOADED : { value: formatHt(recurringNowHt), note: "a month" }),
    },
    {
      label: "Memberships",
      href: tab("people"),
      ...(active === null || net === null ? NOT_LOADED : { value: `${active} active`, note: `${signed(net)} this month` }),
    },
    { label: "Open space", href: tab("space"), ...openSpace(peakShare, input.noSeats) },
    {
      label: "Opportunities",
      href: tab("opportunities"),
      ...(won === null || arrived === null ? NOT_LOADED : { value: `${won} won of ${arrived}`, note: "arrived this month" }),
    },
  ]
}

function openSpace(peakShare: number | null, noSeats?: boolean) {
  if (noSeats) return { value: "–", note: "no hot desks yet" }
  if (peakShare === null) return NOT_LOADED
  // More people than desks can be there at once.
  return { value: `${percent(Math.min(peakShare, 1))} full`, note: "at the busiest this month" }
}
