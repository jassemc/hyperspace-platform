import type { DayPassMonthDto, MembershipMovementDto, OpportunityMonthDto } from "@/lib/service/HsService"
import { addUp } from "./add-up"
import { counted } from "./figures-text"
import type { NowFigure } from "./report-card"

/** Without a check-in for this long, a member is quiet. */
export const QUIET_DAYS = 14

/** Rounded before the unit is chosen, so it never reads "60 minutes" or "24 hours". */
export function duration(hours: number | null): string {
  if (hours === null) return "–"
  const minutes = Math.round(hours * 60)
  if (minutes < 60) return counted(minutes, "minute")
  const wholeHours = Math.round(hours)
  return wholeHours < 24 ? counted(wholeHours, "hour") : counted(Math.round(hours / 24), "day")
}

const opportunities = (count: number) => counted(count, "opportunity", "opportunities")

export function firstContact(hours: number | null, contacted: number): NowFigure {
  return {
    label: "First contact after",
    value: duration(hours),
    note:
      hours === null
        ? "none has been answered since this was added"
        : `on average, over ${opportunities(contacted)}, counted since this was added`,
  }
}

export function timeToWon(days: number | null, won: number): NowFigure {
  return {
    label: "Won after",
    value: duration(days === null ? null : days * 24),
    note: days === null ? "none has been won yet" : `on average, over ${opportunities(won)}`,
  }
}

export function sumMovement(months: Pick<MembershipMovementDto, "started" | "ended">[]) {
  const started = addUp(months.map((month) => month.started))
  const ended = addUp(months.map((month) => month.ended))
  return { started, ended, net: started - ended }
}

export const sumOpportunities = (months: Pick<OpportunityMonthDto, "arrived" | "won" | "lost">[]) => ({
  arrived: addUp(months.map(({ arrived }) => arrived)),
  won: addUp(months.map(({ won }) => won)),
  lost: addUp(months.map(({ lost }) => lost)),
})

export const sumPasses = (months: Pick<DayPassMonthDto, "sold" | "paid" | "incomeHt">[]) => ({
  sold: addUp(months.map(({ sold }) => sold)),
  paid: addUp(months.map(({ paid }) => paid)),
  incomeHt: addUp(months.map(({ incomeHt }) => incomeHt)),
})
