"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { type ActionState, num, problem, text, textOrNull } from "@/lib/action-state"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { updateBusinessSettings } from "@/lib/service"
import type { AddressDto } from "@/lib/service/HsService"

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

export async function updateBusinessSettingsAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const vatRate = num(formData, "vatRate")
    const stampDuty = num(formData, "stampDuty")
    const invoicePrefix = text(formData, "invoicePrefix")
    if (vatRate === undefined) return { success: false, error: "Enter the VAT for new prices." }
    if (stampDuty === undefined) return { success: false, error: "Enter the stamp duty, or 0 for none." }
    if (!invoicePrefix) return { success: false, error: "Enter a prefix." }

    await updateBusinessSettings({
      legalName: textOrNull(formData, "legalName"),
      taxId: textOrNull(formData, "taxId"),
      registrationNumber: textOrNull(formData, "registrationNumber"),
      address: address(formData),
      email: textOrNull(formData, "email"),
      phone: textOrNull(formData, "phone"),
      iban: textOrNull(formData, "iban"),
      vatRate,
      stampDuty,
      invoicePrefix,
    })
    revalidateTag(STATS_CACHE_TAGS.businessSettings)
    revalidatePath("/settings/business")
    return { success: true }
  } catch (error) {
    return problem(error, "The business details could not be saved.")
  }
}
