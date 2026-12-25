import { apiString } from "@/lib/api-value"
import type { OpportunityDto } from "@/lib/service/HsService"

const comparable = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase()

/**
 * What was typed with this request and differs from the member's record: one
 * member can hold several leads, one per website request. The member summary
 * has no phone, so any typed phone is returned.
 */
export function differentContact(opportunity: OpportunityDto): {
  name: string | null
  phone: string | null
} {
  const name = apiString(opportunity.contactName)?.trim() || null
  const memberName = opportunity.member?.fullName ?? ""
  return {
    name: name && comparable(name) !== comparable(memberName) ? name : null,
    phone: apiString(opportunity.contactPhone)?.trim() || null,
  }
}
