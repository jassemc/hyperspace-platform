"use server"

import { type ActionState, num, text } from "@/lib/action-state"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { changes, saveSettings } from "../save-settings"
import { autoRenewTicked } from "./auto-renewal"

/** `before` is what the form opened with. */
export async function updateBillingAction(
  prevState: ActionState,
  formData: FormData,
  before: BusinessSettingsDto,
): Promise<ActionState> {
  const vatRate = num(formData, "vatRate")
  const stampDuty = num(formData, "stampDuty")
  const paymentDays = num(formData, "paymentDays")
  const invoicePrefix = text(formData, "invoicePrefix")?.toUpperCase()
  if (vatRate === undefined) return { success: false, error: "Enter the VAT for new prices." }
  if (stampDuty === undefined) return { success: false, error: "Enter the stamp duty, or 0 for none." }
  if (paymentDays === undefined) return { success: false, error: "Enter the days to pay, or 0 for the same day." }
  if (!Number.isInteger(paymentDays) || paymentDays < 0 || paymentDays > 365) {
    return { success: false, error: "The days to pay are a whole number from 0 to 365." }
  }
  if (!invoicePrefix) return { success: false, error: "Enter a prefix." }

  const autoRenewMemberships = autoRenewTicked(formData)
  const changed = changes({ vatRate, stampDuty, paymentDays, invoicePrefix, autoRenewMemberships }, before)
  if (changed.invoicePrefix && !/^[A-Z0-9]{1,10}$/.test(changed.invoicePrefix)) {
    return { success: false, error: "The prefix can only have letters and digits, 10 at most." }
  }
  return saveSettings(changed, "The billing settings could not be saved.")
}
