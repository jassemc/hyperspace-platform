"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, num, problem, text, textList, textOrNull } from "@/lib/action-state"
import { createResourceRate, updateResourceRate } from "@/lib/service"
import type { RateIntervalType, UpdateResourceRateDto } from "@/lib/service/HsService"

export async function createResourceRateAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const name = text(formData, "name")
    const resourceTypeId = text(formData, "resourceTypeId")
    const intervalType = text(formData, "intervalType") as RateIntervalType | undefined
    const priceHt = num(formData, "priceHt")
    if (!name) return { success: false, error: "Give it a name." }
    if (!resourceTypeId || !intervalType) return { success: false, error: "Choose a room type and how it is paid." }
    if (priceHt === undefined || priceHt < 0) return { success: false, error: "Enter a price of 0 or more." }

    await createResourceRate({
      name,
      code: text(formData, "code"),
      description: text(formData, "description"),
      resourceTypeId,
      intervalType,
      isWeekendRate: formData.get("isWeekendRate") === "on",
      priceHt,
      vatRate: num(formData, "vatRate"),
      extraIds: textList(formData, "extraIds"),
    })
    revalidatePath("/billing/resource-rates")
    return { success: true }
  } catch (error) {
    return problem(error, "The price could not be saved.")
  }
}

/** The room type, the time and the weekend cannot change: the API refuses them here. */
export async function updateResourceRateAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The price is missing. Reload the page." }

    const data = {
      name: text(formData, "name"),
      code: textOrNull(formData, "code"),
      description: textOrNull(formData, "description"),
      priceHt: num(formData, "priceHt"),
      vatRate: num(formData, "vatRate"),
      extraIds: textList(formData, "extraIds"),
    }
    await updateResourceRate(id, data as UpdateResourceRateDto)
    revalidatePath("/billing/resource-rates")
    return { success: true }
  } catch (error) {
    return problem(error, "The price could not be saved.")
  }
}
