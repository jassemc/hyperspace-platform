"use server"

import { type ActionState, newSlug, num, problem, text, textOrNull } from "@/lib/action-state"
import { createExtra, updateExtra } from "@/lib/service"
import type { UpdateExtraDto } from "@/lib/service/HsService"
import { refreshPages } from "@/lib/refresh-pages"

export async function createExtraAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const name = text(formData, "name")
    const priceHt = num(formData, "priceHt")
    if (!name) return { success: false, error: "Give it a name." }
    if (priceHt === undefined || priceHt < 0) return { success: false, error: "Enter a price of 0 or more." }

    await createExtra({
      name,
      slug: newSlug(formData, name),
      description: text(formData, "description"),
      priceHt,
      vatRate: num(formData, "vatRate"),
      deposit: num(formData, "deposit"),
      amenityId: text(formData, "amenityId"),
    })
    refreshPages()
    return { success: true }
  } catch (error) {
    return problem(error, "The extra could not be saved.")
  }
}

export async function updateExtraAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The extra is missing. Reload the page." }

    const data = {
      name: text(formData, "name"),
      description: textOrNull(formData, "description"),
      priceHt: num(formData, "priceHt"),
      vatRate: num(formData, "vatRate"),
      deposit: num(formData, "deposit"),
      amenityId: textOrNull(formData, "amenityId"),
    }
    await updateExtra(id, data as UpdateExtraDto)
    refreshPages()
    return { success: true }
  } catch (error) {
    return problem(error, "The extra could not be saved.")
  }
}
