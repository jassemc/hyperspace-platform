"use server"

import { type ActionState, num, problem, text, textOrNull } from "@/lib/action-state"
import { createExpenseCategory, updateExpenseCategory } from "@/lib/service"
import { refreshPages } from "@/lib/refresh-pages"

const FAILED = "The category could not be saved."

/** The default is only ever given: making another one the default is what takes it away. */
const isDefault = (formData: FormData) => formData.has("isDefault") || undefined

export async function createExpenseCategoryAction(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const name = text(formData, "name")
    if (!name) return { success: false, error: "Give it a name." }
    await createExpenseCategory({
      name,
      description: text(formData, "description"),
      sortOrder: num(formData, "sortOrder"),
      isDefault: isDefault(formData),
    })
    refreshPages()
    return { success: true }
  } catch (error) {
    return problem(error, FAILED)
  }
}

export async function updateExpenseCategoryAction(_: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The category is missing. Reload the page." }
    const name = text(formData, "name")
    if (!name) return { success: false, error: "Give it a name." }
    await updateExpenseCategory(id, {
      name,
      description: textOrNull(formData, "description"),
      sortOrder: num(formData, "sortOrder"),
      isDefault: isDefault(formData),
    })
    refreshPages()
    return { success: true }
  } catch (error) {
    return problem(error, FAILED)
  }
}
