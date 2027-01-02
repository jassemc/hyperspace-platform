import { apiString } from "@/lib/api-value"
import type { OpportunityDto } from "@/lib/service/HsService"

const comparable = (name: string) =>
  name.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase()

// Arabic-Indic and Extended Arabic-Indic digits as Latin ones.
const latinDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) & 0xf))

// A Tunisian number reads the same with or without 216, after "+" or "00", and
// a "(0)" after a country code is not dialled. Text with no digits stays itself.
const comparablePhone = (phone: string) =>
  latinDigits(phone)
    .replace(/(?<=\d\D*)\(0\)/, "")
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(/^216(?=\d{8}$)/, "") || phone.trim()

/**
 * What was typed with this request and differs from the member's record: one
 * member can hold several leads, one per website request. The company is always
 * given, since a lead's member carries none to compare it with.
 */
export function differentContact(
  opportunity: Pick<OpportunityDto, "contactName" | "contactPhone" | "contactCompany"> & {
    member?: Pick<OpportunityDto["member"], "fullName" | "phone"> | null
  },
): {
  name: string | null
  phone: string | null
  company: string | null
} {
  const name = apiString(opportunity.contactName)?.trim() || null
  const memberName = opportunity.member?.fullName ?? ""
  const phone = apiString(opportunity.contactPhone)?.trim() || null
  const memberPhone = apiString(opportunity.member?.phone) ?? ""
  return {
    name: name && comparable(name) !== comparable(memberName) ? name : null,
    phone: phone && comparablePhone(phone) !== comparablePhone(memberPhone) ? phone : null,
    company: apiString(opportunity.contactCompany)?.trim() || null,
  }
}
