"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { type ActionState, problem, text } from "@/lib/action-state"
import { createExpense, deleteExpense, updateExpense } from "@/lib/service"
import { asEnum } from "@/lib/search-params"
import { EXPENSE_METHODS, parseAmount } from "./expense-values"

const NOT_SAVED = "Could not save the expense. Try again."

/** A refusal says what to change. Any other failure has no words for the desk. */
function failed(error: unknown, fallback: string): ActionState {
  const state = problem(error, fallback)
  return state.status && state.status < 500 ? state : { success: false, error: fallback }
}

function revalidate() {
  revalidatePath("/billing/expenses")
  revalidatePath("/today")
  revalidatePath("/reports")
  revalidateTag(STATS_CACHE_TAGS.expenses)
}

function fields(formData: FormData) {
  const amount = parseAmount(text(formData, "amount") ?? "")
  const categoryId = text(formData, "categoryId")
  const description = text(formData, "description")
  if (amount === null) return "Type an amount above zero, like 86.400."
  if (!categoryId) return "Choose a category."
  if (!description) return "Say what was bought."
  const method = asEnum(text(formData, "method"), EXPENSE_METHODS.map(({ value }) => value))
  return { amount, categoryId, description, spentOn: text(formData, "spentOn"), method }
}

export async function createExpenseAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const data = fields(formData)
  if (typeof data === "string") return { success: false, error: data }
  try {
    await createExpense(data)
    revalidate()
    return { success: true }
  } catch (error) {
    return failed(error, NOT_SAVED)
  }
}

export async function updateExpenseAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const id = text(formData, "id")
  if (!id) return { success: false, error: NOT_SAVED }
  const data = fields(formData)
  if (typeof data === "string") return { success: false, error: data }
  try {
    await updateExpense(id, data)
    revalidate()
    return { success: true }
  } catch (error) {
    return failed(error, NOT_SAVED)
  }
}

export async function deleteExpenseAction(id: string): Promise<ActionState> {
  try {
    await deleteExpense(id)
  } catch (error) {
    // Someone else deleted it first, which is what was asked for.
    if ((error as { status?: number })?.status !== 404) return failed(error, "Could not delete the expense. Try again.")
  }
  revalidate()
  return { success: true }
}
