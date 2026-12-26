import type { Customer } from "@/components/form/customer-picker"
import type { BookingDto, CompanyDto, MemberDto } from "@/lib/service/HsService"
import { toWallClock } from "@/lib/slots"
import type { SlotValue } from "./booking-slot-picker"

/** What the opener already knows: a calendar cell, or whose page it is. */
export interface BookingPrefill {
  resourceId?: string
  startsAt?: string
  endsAt?: string
  resourceName?: string
  memberId?: string
  companyId?: string
  customerName?: string
}

/**
 * The times to start from, in the location's zone and through the same helper
 * the slot picker writes with: a one-character difference would read as a move.
 */
export function seedSlot(
  booking: BookingDto | null | undefined,
  prefill: BookingPrefill | undefined,
  timeZone: string
): SlotValue | null {
  const { startsAt, endsAt } = booking ?? prefill ?? {}
  if (!startsAt || !endsAt) return null
  return { startsAt: toWallClock(startsAt, timeZone), endsAt: toWallClock(endsAt, timeZone) }
}

export function seedCustomer(
  booking: BookingDto | null | undefined,
  prefill: BookingPrefill | undefined,
  members: MemberDto[] = [],
  companies: CompanyDto[] = []
): Customer | null {
  if (booking) {
    if (booking.member) return { id: booking.member.id, kind: "member", title: booking.member.fullName, detail: "Member" }
    if (booking.company) return { id: booking.company.id, kind: "company", title: booking.company.name, detail: "Company" }
    return null
  }
  if (prefill?.memberId) {
    const name = prefill.customerName ?? members.find(({ id }) => id === prefill.memberId)?.fullName
    return { id: prefill.memberId, kind: "member", title: name ?? "This member", detail: "Member" }
  }
  if (prefill?.companyId) {
    const name = prefill.customerName ?? companies.find(({ id }) => id === prefill.companyId)?.name
    return { id: prefill.companyId, kind: "company", title: name ?? "This company", detail: "Company" }
  }
  return null
}
