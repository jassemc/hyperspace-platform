"use server"

import { revalidateTag } from "next/cache"
import { refreshBilling } from "@/app/billing/refresh"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { num, problem, text, textOrNull, type ActionState } from "@/lib/action-state"
import { createCharge, deleteCharge, updateCharge } from "@/lib/service"
import type { CreateChargeDto } from "@/lib/service/HsService"
import { CREATABLE_CHARGE_KINDS, type CreatableChargeKind } from "./charge-meta"

function refreshCharges() {
  refreshBilling()
  // Member and company status consider charges.
  revalidateTag(STATS_CACHE_TAGS.members)
  revalidateTag(STATS_CACHE_TAGS.companies)
}

export async function createChargeAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const kind = text(formData, "kind") as CreatableChargeKind | undefined
    const memberId = text(formData, "memberId")
    const companyId = text(formData, "companyId")

    if (!kind || !CREATABLE_CHARGE_KINDS.includes(kind)) {
      return { success: false, error: "Select a charge kind that can be raised manually" }
    }
    if (!memberId && !companyId) return { success: false, error: "Choose a person or a company" }
    if (memberId && companyId) {
      return { success: false, error: "A charge belongs to a person or a company, not both" }
    }

    const data: CreateChargeDto = {
      kind,
      memberId,
      companyId,
      planId: text(formData, "planId"),
      description: text(formData, "description"),
      amountHt: num(formData, "amountHt"),
      vatRate: num(formData, "vatRate"),
      accountingCode: text(formData, "accountingCode"),
    }

    await createCharge(data)
    refreshCharges()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to create charge")
  }
}

/** The customer stays: a charge typed for the wrong one is deleted and added again. */
export async function updateChargeAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The charge could not be saved. Reload and try again." }

    await updateCharge(id, {
      kind: text(formData, "kind") as CreatableChargeKind | undefined,
      description: text(formData, "description"),
      amountHt: num(formData, "amountHt"),
      vatRate: num(formData, "vatRate"),
      accountingCode: textOrNull(formData, "accountingCode"),
    })
    refreshCharges()
    return { success: true }
  } catch (error) {
    return problem(error, "The charge could not be saved.")
  }
}

export async function deleteChargeAction(id: string): Promise<ActionState> {
  try {
    await deleteCharge(id)
    refreshCharges()
    return { success: true }
  } catch (error) {
    return problem(error, "Could not delete the charge. Reload the page and try again.")
  }
}
