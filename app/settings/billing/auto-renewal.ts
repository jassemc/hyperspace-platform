import { formatCalendarDate } from "@/lib/format"
import type { BusinessSettingsDto } from "@/lib/service/HsService"

type Switch = Pick<BusinessSettingsDto, "autoRenewMemberships" | "autoRenewFrom">

/** The name of the tick in the form. */
export const AUTO_RENEW_FIELD = "autoRenewMemberships"

/** What switching it on means, said under the switch and before it is confirmed. */
export const AUTO_RENEW_WORDS = [
  "Each membership gets the fee of its next month added by itself, on the day it is due.",
  "A draft invoice is prepared for you to check and issue.",
  "Memberships that are already overdue when you switch this on are not touched: renew those by hand.",
]

/** Asked before it is switched on. */
export const AUTO_RENEW_CONFIRM =
  "From today, the fee of each membership's next month is added by itself on the day it is due, and a draft invoice is prepared for you to check and issue. Memberships that are already overdue are not touched: renew those by hand."

/** How the switch stands, in a word and the day it was switched on. */
export function autoRenewStanding({ autoRenewMemberships, autoRenewFrom }: Switch): string {
  if (!autoRenewMemberships) return "Off"
  return autoRenewFrom ? `On since ${formatCalendarDate(autoRenewFrom)}` : "On"
}

/** A tick sends "on", and nothing when it is empty. */
export const autoRenewTicked = (data: FormData): boolean => data.get(AUTO_RENEW_FIELD) === "on"

/** Switching it on starts billing without anyone at the desk, so the form asks first. Off needs no question. */
export const turnsAutoRenewOn = (data: FormData, before: Switch): boolean =>
  autoRenewTicked(data) && !before.autoRenewMemberships
