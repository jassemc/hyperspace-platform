"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, num, problem, text, textList } from "@/lib/action-state"
import { archiveDiscount, createDiscount, updateDiscount } from "@/lib/service"
import type { CreateDiscountDto, DiscountKind, UpdateDiscountDto } from "@/lib/service/HsService"

/** Shared by create and update: one value type, right targets for the kind. */
function readValueAndTargets(formData: FormData, kind: DiscountKind): { error?: string; data?: Partial<CreateDiscountDto> } {
  const valueType = text(formData, "valueType") // "percent" | "amount"
  const percentOff = valueType === "percent" ? num(formData, "percentOff") : undefined
  const amountOffHt = valueType === "amount" ? num(formData, "amountOffHt") : undefined
  if (percentOff === undefined && amountOffHt === undefined) {
    return { error: "Enter how much it takes off." }
  }
  if (percentOff !== undefined && (percentOff <= 0 || percentOff > 100)) {
    return { error: "The percent must be above 0 and at most 100." }
  }
  if (amountOffHt !== undefined && amountOffHt <= 0) {
    return { error: "The amount must be above 0." }
  }
  const appliesToAll = formData.get("appliesToAll") === "on"
  const planIds = kind === "plan" && !appliesToAll ? textList(formData, "planIds") : []
  const resourceRateIds = kind === "resource_rate" && !appliesToAll ? textList(formData, "resourceRateIds") : []
  if (kind === "plan" && !appliesToAll && planIds.length === 0) return { error: "Choose at least one plan." }
  if (kind === "resource_rate" && !appliesToAll && resourceRateIds.length === 0) return { error: "Choose at least one room price." }
  const validFrom = text(formData, "validFrom")
  const validUntil = text(formData, "validUntil")
  if (validFrom && validUntil && validUntil < validFrom) return { error: "The last day is before the first day." }
  return { data: { percentOff, amountOffHt, planIds, resourceRateIds, appliesToAll, validFrom, validUntil } }
}

export async function createDiscountAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const name = text(formData, "name")
    const code = text(formData, "code")?.toUpperCase()
    const kind = text(formData, "kind") as DiscountKind | undefined
    if (!name) return { success: false, error: "Give it a name." }
    if (!code) return { success: false, error: "Give it a code." }
    if (!kind) return { success: false, error: "Choose what it is for." }
    const read = readValueAndTargets(formData, kind)
    if (read.error) return { success: false, error: read.error }
    const isPublic = formData.get("isPublic") === "on"
    const data: CreateDiscountDto = { name, code, kind, isPublic, ...read.data }
    await createDiscount(data)
    revalidatePath("/billing/discounts")
    return { success: true }
  } catch (error) {
    return problem(error, "The discount could not be saved.")
  }
}

export async function updateDiscountAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const kind = text(formData, "kind") as DiscountKind | undefined // hidden field; kind is immutable
    if (!id || !kind) return { success: false, error: "The discount is missing. Reload the page." }
    const read = readValueAndTargets(formData, kind)
    if (read.error) return { success: false, error: read.error }
    const isPublic = formData.get("isPublic") === "on"
    const data: UpdateDiscountDto = { name: text(formData, "name"), code: text(formData, "code")?.toUpperCase(), isPublic, ...read.data }
    // A blank date field must clear the bound, not leave it untouched: the
    // generated client keeps `null` in the request body and drops
    // `undefined`, and the backend now treats `null` as "clear this date".
    // Valid on every kind now, so always resolve it explicitly.
    data.validFrom = text(formData, "validFrom") ?? null
    data.validUntil = text(formData, "validUntil") ?? null
    await updateDiscount(id, data)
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
