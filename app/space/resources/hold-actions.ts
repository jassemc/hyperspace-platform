"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, problem, text } from "@/lib/action-state"
import { businessToday, nextDay } from "@/lib/format"
import { createResourceHold, deleteResourceHold, updateResourceHold } from "@/lib/service"
import type { ResourceHeldDto } from "@/lib/service/HsService"

/** Marks a room as taken, or changes the mark whose `id` is posted. */
export async function saveHoldAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const resourceId = text(formData, "resourceId")
    const startsAt = text(formData, "startsAt")
    const last = text(formData, "lastDay")
    const reason = text(formData, "reason")
    if (!resourceId || !startsAt) return { success: false, error: "Choose a first day." }
    if (last && last < startsAt) return { success: false, error: "The last day cannot be before the first." }
    if (!reason?.trim()) return { success: false, error: "Say who or what it is for." }

    const hold = { startsAt, endsAt: last ? nextDay(last) : null, reason: reason.trim() }
    await (id ? updateResourceHold(id, hold) : createResourceHold({ resourceId, ...hold }))
    revalidatePath("/space/resources")
    return { success: true }
  } catch (error) {
    return problem(error, "This could not be saved.")
  }
}

/** Refusals that only an outdated page runs into. */
const OUTDATED = new Set(["resource_hold_not_found", "date_range_invalid"])

/** Free from today on. One that began before today keeps those days; any other goes as if never made. */
export async function freeHoldAction({ id, startsAt }: Pick<ResourceHeldDto, "id" | "startsAt">): Promise<ActionState> {
  try {
    const today = businessToday()
    await (startsAt < today ? updateResourceHold(id, { endsAt: today }) : deleteResourceHold(id))
    revalidatePath("/space/resources")
    return { success: true }
  } catch (error) {
    const refused = problem(error, "The room could not be freed.")
    if (!OUTDATED.has(refused.problemType ?? "")) return refused
    revalidatePath("/space/resources")
    return { ...refused, error: "Someone just changed these days. Look at them again before you free it." }
  }
}
