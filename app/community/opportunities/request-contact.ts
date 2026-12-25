import { apiString } from "@/lib/api-value"
import type { OpportunityDto } from "@/lib/service/HsService"

const comparable = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase()

// A Tunisian number reads the same with or without 216, after "+" or "00".
const comparablePhone = (phone: string) =>
  phone
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(/^216(?=\d{8}$)/, "")

/**
 * What was typed with this request and differs from the member's record: one
 * member can hold several leads, one per website request.
 */
export function differentContact(opportunity: OpportunityDto): {
  name: string | null
  phone: string | null
} {
  const name = apiString(opportunity.contactName)?.trim() || null
  const memberName = opportunity.member?.fullName ?? ""
  const phone = apiString(opportunity.contactPhone)?.trim() || null
  const memberPhone = apiString(opportunity.member?.phone) ?? ""
  return {
    name: name && comparable(name) !== comparable(memberName) ? name : null,
    phone: phone && comparablePhone(phone) !== comparablePhone(memberPhone) ? phone : null,
  }
}
