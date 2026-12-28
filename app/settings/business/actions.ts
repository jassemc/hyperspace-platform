"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { type ActionState, num, problem, text, textOrNull } from "@/lib/action-state"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { updateBusinessSettings } from "@/lib/service"
import type { AddressDto, BusinessSettingsDto, UpdateBusinessSettingsDto } from "@/lib/service/HsService"

const ADDRESS_PARTS = ["street", "zip", "city", "country"] as const

/** Null when every part is empty. */
function address(formData: FormData): AddressDto | null {
  const value: AddressDto = {
    street: text(formData, "street"),
    zip: text(formData, "zip"),
    city: text(formData, "city"),
    country: text(formData, "country"),
  }
  return Object.values(value).some((part) => part !== undefined) ? value : null
}

/** Only the fields that differ from what the form opened with: another admin may have changed the rest since. */
function changes(fields: UpdateBusinessSettingsDto, before: BusinessSettingsDto): UpdateBusinessSettingsDto {
  const same = (name: string) => {
    if (name === "address") return ADDRESS_PARTS.every((part) => (fields.address?.[part] ?? "") === (before.address?.[part] ?? ""))
    const key = name as Exclude<keyof UpdateBusinessSettingsDto, "address">
    return (fields[key] ?? null) === (before[key] ?? null)
  }
  return Object.fromEntries(Object.entries(fields).filter(([name]) => !same(name)))
}

/** The last two digits of an IBAN's start check all the others (ISO 13616; T is 29, N is 23). */
const checksOut = (iban: string) => BigInt(`${iban.slice(4)}2923${iban.slice(2, 4)}`) % BigInt(97) === BigInt(1)

function refusal({ iban, invoicePrefix, email }: UpdateBusinessSettingsDto): string | null {
  if (iban && !/^TN\d{22}$/.test(iban)) return "The IBAN needs TN and 22 digits."
  if (iban && !checksOut(iban)) return "Check the IBAN: one of its digits is wrong."
  if (invoicePrefix && !/^[A-Z0-9]{1,10}$/.test(invoicePrefix)) return "The prefix can only have letters and digits, 10 at most."
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Check the email address."
  return null
}

/** `before` is what the form opened with. */
export async function updateBusinessSettingsAction(
  prevState: ActionState,
  formData: FormData,
  before: BusinessSettingsDto,
): Promise<ActionState> {
  try {
    const vatRate = num(formData, "vatRate")
    const stampDuty = num(formData, "stampDuty")
    const invoicePrefix = text(formData, "invoicePrefix")?.toUpperCase()
    if (vatRate === undefined) return { success: false, error: "Enter the VAT for new prices." }
    if (stampDuty === undefined) return { success: false, error: "Enter the stamp duty, or 0 for none." }
    if (!invoicePrefix) return { success: false, error: "Enter a prefix." }

    const changed = changes({
      legalName: textOrNull(formData, "legalName"),
      taxId: textOrNull(formData, "taxId"),
      registrationNumber: textOrNull(formData, "registrationNumber"),
      address: address(formData),
      email: textOrNull(formData, "email"),
      phone: textOrNull(formData, "phone"),
      iban: textOrNull(formData, "iban")?.replace(/\s/g, "").toUpperCase() ?? null,
      vatRate,
      stampDuty,
      invoicePrefix,
    }, before)
    const refused = refusal(changed)
    if (refused) return { success: false, error: refused }
    if (Object.keys(changed).length === 0) return { success: true }

    await updateBusinessSettings(changed)
    revalidateTag(STATS_CACHE_TAGS.businessSettings)
    revalidatePath("/settings/business")
    return { success: true }
  } catch (error) {
    return problem(error, "The business details could not be saved.")
  }
}
