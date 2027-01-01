import type { StatusTone } from "@/components/status-tag"
import type { DayPassDto, DayPassPayment, MembershipStatus } from "@/lib/service/HsService"

/** A pass is good for one day, so its status says when that is. It cannot be paused. */
export const PASS_STATUS_TABS: { value: MembershipStatus; label: string }[] = [
  { value: "active", label: "Today" },
  { value: "pending", label: "Upcoming" },
  { value: "ended", label: "Past" },
]

const PASS_PAYMENT: Record<DayPassPayment, { label: string; tone: StatusTone }> = {
  paid: { label: "Paid", tone: "good" },
  open: { label: "Not paid", tone: "waiting" },
  not_invoiced: { label: "Not invoiced", tone: "waiting" },
  refunded: { label: "Refunded", tone: "off" },
}

/** How its money stands. One with nothing to pay never waits for an invoice. */
export const passPayment = ({ payment, free }: Pick<DayPassDto, "payment" | "free">): { label: string; tone: StatusTone } =>
  free ? { label: "Free", tone: "good" } : PASS_PAYMENT[payment]

/** "1 of 2 used" */
export const halfDaysUsed = ({ halfDays, halfDaysUsed: used }: DayPassDto): string => `${used} of ${halfDays} used`
