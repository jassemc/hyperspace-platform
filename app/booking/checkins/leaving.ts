import { formatTimeOfDay } from "@/lib/format"
import type { CheckoutTermsDto } from "@/lib/service/HsService"

export interface LeavingTerms extends CheckoutTermsDto {
  timeZone: string
}

/** Leaving then uses a half-day the visit has not paid yet, so staff are asked first. */
export const costsMore = ({ secondHalfDayFrom, secondHalfDaySpent }: CheckoutTermsDto, left: Date): boolean =>
  !secondHalfDaySpent && secondHalfDayFrom !== null && left > new Date(secondHalfDayFrom)

/** What the chosen time does to their half-day credits, or null when it changes nothing. */
export function leavingNote(terms: LeavingTerms, left: Date): { text: string; warn: boolean } | null {
  const { secondHalfDayFrom, secondHalfDaySpent, creditAvailable, timeZone } = terms
  if (!secondHalfDayFrom) return null
  const noon = formatTimeOfDay(secondHalfDayFrom, timeZone)
  if (costsMore(terms, left)) {
    return creditAvailable
      ? { text: `They stayed past ${noon}, so this uses a second half-day credit.`, warn: true }
      : { text: `They stayed past ${noon}, which needs a second half-day, and they have none left. Half a day stays unpaid.`, warn: true }
  }
  if (secondHalfDaySpent && left <= new Date(secondHalfDayFrom)) {
    return { text: "The second half-day credit goes back to them.", warn: false }
  }
  return { text: secondHalfDaySpent ? "Both half-days of this day are already paid." : `Up to ${noon} it is one half-day credit.`, warn: false }
}
