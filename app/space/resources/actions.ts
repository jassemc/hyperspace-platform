"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, newSlug, num, problem, text, textList, textOrNull } from "@/lib/action-state"
import { createResource, updateResource, uploadResourceImage, deleteResourceImage } from "@/lib/service"
import type { AvailabilityPeriodDto, UpdateResourceDto } from "@/lib/service/HsService"
import { ownHoursProblem, readOwnHours } from "./own-hours"

/** Posted as instants, worked out in the zone of the location. */
function availability(formData: FormData): AvailabilityPeriodDto[] | undefined {
  try {
    const periods = JSON.parse(text(formData, "availability") ?? "") as AvailabilityPeriodDto[]
    return periods.filter(({ startDate }) => startDate).map(({ startDate, endDate }) => ({ startDate, endDate: endDate || null }))
  } catch {
    return undefined
  }
}

/** Null is no limit. Undefined when it was not asked, which leaves it as it is. */
const limit = (formData: FormData, field: string) => (formData.has(field) ? (num(formData, field) ?? null) : undefined)

/** What is ticked becomes the whole new set. */
const ticked = (formData: FormData) => ({
  amenityIds: textList(formData, "amenityIds"),
  rateIds: textList(formData, "rateIds"),
  targetPlanIds: textList(formData, "targetPlanIds"),
  availability: availability(formData),
  minDurationMin: limit(formData, "minDurationMin"),
  maxDurationMin: limit(formData, "maxDurationMin"),
  bookingGapMin: limit(formData, "bookingGapMin"),
  minNoticeHours: limit(formData, "minNoticeHours"),
  maxAdvanceDays: limit(formData, "maxAdvanceDays"),
  cancellationHours: num(formData, "cancellationHours"),
  hidden: formData.get("hidden") === "on",
})

/** Undefined when there are none, so what is inside stays as it is. */
function changedIds(formData: FormData, field: string): string[] | undefined {
  const ids = textList(formData, field)
  return ids.length > 0 ? ids : undefined
}

/**
 * The API stores the photo on a room that exists, so it follows the rest.
 * Returns why it was refused, or null.
 */
async function savePhoto(id: string, formData: FormData): Promise<string | null> {
  const file = formData.get("photo")
  try {
    if (file instanceof File && file.size > 0) await uploadResourceImage(id, { file })
    else if (formData.get("removePhoto") === "true") await deleteResourceImage(id)
    return null
  } catch (error) {
    return problem(error, "The photo could not be saved.").error ?? null
  }
}

/** `photoProblem`: the room was added, but without its photo. */
export type RoomState = ActionState & { photoProblem?: string }

export async function createResourceAction(prevState: RoomState, formData: FormData): Promise<RoomState> {
  try {
    const locationId = text(formData, "locationId")
    const resourceTypeId = text(formData, "resourceTypeId")
    const name = text(formData, "name")
    const capacity = num(formData, "capacity")
    if (!locationId) return { success: false, error: "Choose a location." }
    if (!resourceTypeId) return { success: false, error: "Choose a room type." }
    if (!name) return { success: false, error: "Give it a name." }
    if (!capacity || capacity < 1) return { success: false, error: "Enter how many people fit, at least 1." }
    const bookingTimes = readOwnHours(formData)
    const wrongHours = bookingTimes && ownHoursProblem(bookingTimes)
    if (wrongHours) return { success: false, error: wrongHours }

    const room = await createResource({
      locationId,
      resourceTypeId,
      name,
      slug: newSlug(formData, name),
      capacity,
      description: text(formData, "description"),
      parentId: text(formData, "parentId"),
      childIds: changedIds(formData, "addChildIds"),
      bookingTimes: bookingTimes ?? undefined,
      ...ticked(formData),
    })
    const photoProblem = await savePhoto(room.id, formData)
    revalidatePath("/space/resources")
    return photoProblem ? { success: true, photoProblem } : { success: true }
  } catch (error) {
    return problem(error, "The room could not be saved.")
  }
}

export async function updateResourceAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The room is missing. Reload the page." }
    const bookingTimes = readOwnHours(formData)
    const wrongHours = bookingTimes && ownHoursProblem(bookingTimes)
    if (wrongHours) return { success: false, error: wrongHours }

    const data = {
      name: text(formData, "name"),
      description: textOrNull(formData, "description"),
      capacity: num(formData, "capacity"),
      resourceTypeId: text(formData, "resourceTypeId"),
      locationId: text(formData, "locationId"),
      // Null takes it out of the room around it.
      parentId: textOrNull(formData, "parentId"),
      addChildIds: changedIds(formData, "addChildIds"),
      removeChildIds: changedIds(formData, "removeChildIds"),
      // Null goes back to the hours of the space.
      bookingTimes,
      ...ticked(formData),
    }
    await updateResource(id, data as UpdateResourceDto)
    const photoProblem = await savePhoto(id, formData)
    revalidatePath("/space/resources")
    if (photoProblem) return { success: false, error: `The rest is saved, but not the photo: ${photoProblem}` }
    return { success: true }
  } catch (error) {
    return problem(error, "The room could not be saved.")
  }
}

/**
 * The API exposes no DELETE for resources, so retiring one is a soft delete:
 * `active: false` takes it out of circulation and can be reversed. See
 * docs/backend-api-issues.md if a hard delete is added later.
 */
export async function setResourceActiveAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = formData.get("id") as string
    if (!id) {
      return { success: false, error: "Resource ID is required" }
    }

    const active = formData.get("active") === "true"

    await updateResource(id, { active })
    revalidatePath("/space/resources")
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to update the resource")
  }
}
