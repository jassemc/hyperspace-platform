"use server"

import { unsureAfter } from "@/app/billing/refresh"
import { refreshPages } from "@/lib/refresh-pages"
import { type ActionState, problem } from "@/lib/action-state"
import { deletePayment, updatePayment } from "@/lib/service"
import type { UpdatePaymentDto } from "@/lib/service/HsService"

export async function updatePaymentAction(id: string, changes: UpdatePaymentDto): Promise<ActionState> {
  try {
    await updatePayment(id, changes)
    refreshPages()
    return { success: true }
  } catch (error) {
    unsureAfter(error)
    return problem(error, "Could not confirm the correction. Reload the page and look before you try again.")
  }
}

export async function deletePaymentAction(id: string): Promise<ActionState> {
  try {
    await deletePayment(id)
    refreshPages()
    return { success: true }
  } catch (error) {
    unsureAfter(error)
    return problem(error, "Could not confirm that it was removed. Reload the page and look before you try again.")
  }
}
