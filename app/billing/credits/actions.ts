"use server"

import { revalidatePath } from "next/cache"
import { clearableText, num, problem, text, textOrNull, type ActionState } from "@/lib/action-state"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import { grantCredit, updateCredit, deleteCredit } from "@/lib/service"
import type { GrantCreditDto, UpdateCreditDto } from "@/lib/service/HsService"

function revalidate() {
  revalidatePath("/billing/credits")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
}

export async function grantCreditAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const membershipId = text(formData, "membershipId")
    const creditType = text(formData, "creditType")
    const amount = num(formData, "amount")

    if (!membershipId) return { success: false, error: "Select a membership" }
    if (!creditType) return { success: false, error: "A credit type is required" }
    if (amount === undefined || amount <= 0) {
      return { success: false, error: "Enter an amount greater than 0" }
    }

    const data: GrantCreditDto = {
      membershipId,
      creditType,
      amount,
      expiresAt: text(formData, "expiresAt"),
      // Scopes the grant to one resource type when set.
      resourceTypeId: text(formData, "resourceTypeId"),
      reason: text(formData, "reason"),
    }

    await grantCredit(data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to grant credit")
  }
}

export async function updateCreditAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Credit ID is required" }

    const data: UpdateCreditDto = {
      expiresAt: textOrNull(formData, "expiresAt"),
      resourceTypeId: textOrNull(formData, "resourceTypeId"),
      reason: clearableText(formData, "reason"),
    }

    await updateCredit(id, data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to update credit")
  }
}

export async function deleteCreditAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Credit ID is required" }

    await deleteCredit(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to delete credit")
  }
}
