import { formatHt, formatSum, formatTtc } from "@/lib/format"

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

const signed = (count: number) => (count > 0 ? `+${count}` : count < 0 ? `−${-count}` : "0")

/** How this month is going, in six figures. */
export function topRow(input: TopRowInput): TopFigure[] {
  const { received, spent, recurringNowHt, active, net, peakShare, won, arrived } = input
  const before = (amount: number | null) =>
    amount === null ? "last month could not be loaded" : `${formatSum(amount)} ${input.beforeLabel}`

  return [
    {
      label: "Received",
      href: "#money",
      ...(received === null ? NOT_LOADED : { value: formatTtc(received), note: before(input.receivedBefore) }),
    },
    {
      label: "Spent",
      href: "#running-costs",
      ...(spent === null ? NOT_LOADED : { value: formatSum(spent), note: before(input.spentBefore) }),
    },
    {
      label: "Recurring income",
      href: "#money",
      ...(recurringNowHt === null ? NOT_LOADED : { value: formatHt(recurringNowHt), note: "a month" }),
    },
    {
      label: "Memberships",
      href: "#people",
      ...(active === null || net === null ? NOT_LOADED : { value: `${active} active`, note: `${signed(net)} this month` }),
    },
    { label: "Open space", href: "#space", ...openSpace(peakShare, input.noSeats) },
    {
      label: "Opportunities",
      href: "#opportunities",
      ...(won === null || arrived === null ? NOT_LOADED : { value: `${won} won of ${arrived}`, note: "arrived this month" }),
    },
  ]
}

function openSpace(peakShare: number | null, noSeats?: boolean) {
  if (noSeats) return { value: "–", note: "no hot desks yet" }
  if (peakShare === null) return NOT_LOADED
  // More people than desks can be there at once.
  return { value: `${Math.min(Math.round(peakShare * 100), 100)}% full`, note: "at the busiest this month" }
}
