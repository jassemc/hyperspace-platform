"use server"

import { type ActionState, text, textOrNull } from "@/lib/action-state"
import type { AddressDto, BusinessSettingsDto, UpdateBusinessSettingsDto } from "@/lib/service/HsService"
import { changes, saveSettings } from "../save-settings"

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

/** The last two digits of an IBAN's start check all the others (ISO 13616; T is 29, N is 23). */
const checksOut = (iban: string) => BigInt(`${iban.slice(4)}2923${iban.slice(2, 4)}`) % BigInt(97) === BigInt(1)

function refusal({ iban, email }: UpdateBusinessSettingsDto): string | null {
  if (iban && !/^TN\d{22}$/.test(iban)) return "The IBAN needs TN and 22 digits."
  if (iban && !checksOut(iban)) return "Check the IBAN: one of its digits is wrong."
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Check the email address."
  return null
}

/** `before` is what the form opened with. */
export async function updateBusinessAction(
  prevState: ActionState,
  formData: FormData,
  before: BusinessSettingsDto,
): Promise<ActionState> {
  const changed = changes({
    legalName: textOrNull(formData, "legalName"),
    taxId: textOrNull(formData, "taxId"),
    registrationNumber: textOrNull(formData, "registrationNumber"),
    address: address(formData),
    email: textOrNull(formData, "email"),
    phone: textOrNull(formData, "phone"),
    iban: textOrNull(formData, "iban")?.replace(/\s/g, "").toUpperCase() ?? null,
  }, before)
  const refused = refusal(changed)
  if (refused) return { success: false, error: refused }
  return saveSettings(changed, "The business details could not be saved.")
}
