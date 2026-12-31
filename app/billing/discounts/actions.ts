"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, problem, text } from "@/lib/action-state"
import { archiveDiscount, createDiscount, updateDiscount } from "@/lib/service"
import { createBody, updateBody } from "./discount-body"

export async function createDiscountAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const read = createBody(formData)
    if ("error" in read) return { success: false, error: read.error }
    await createDiscount(read.body)
    revalidatePath("/billing/discounts")
    return { success: true }
  } catch (error) {
    return problem(error, "The discount could not be saved.")
  }
}

export async function updateDiscountAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const read = updateBody(formData)
    if ("error" in read) return { success: false, error: read.error }
    await updateDiscount(read.id, read.body)
    revalidatePath("/billing/discounts")
    return { success: true }
  } catch (error) {
    return problem(error, "The discount could not be saved.")
  }
}

export async function archiveDiscountAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The discount is missing. Reload the page." }
    await archiveDiscount(id)
    revalidatePath("/billing/discounts")
    return { success: true }
  } catch (error) {
    return problem(error, "The discount could not be archived.")
  }
}
