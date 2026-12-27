"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, num, problem, text, textList, textOrNull } from "@/lib/action-state"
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

/** What is ticked becomes the whole new set. */
const ticked = (formData: FormData) => ({
  amenityIds: textList(formData, "amenityIds"),
  rateIds: textList(formData, "rateIds"),
  targetPlanIds: textList(formData, "targetPlanIds"),
  availability: availability(formData),
})

export async function createResourceAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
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

    await createResource({
      locationId,
      resourceTypeId,
      name,
      capacity,
      description: text(formData, "description"),
      bookingTimes: bookingTimes ?? undefined,
      ...ticked(formData),
    })
    revalidatePath("/space/resources")
    return { success: true }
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
      // Null goes back to the hours of the space.
      bookingTimes,
      ...ticked(formData),
    }
    await updateResource(id, data as UpdateResourceDto)
    revalidatePath("/space/resources")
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

/**
 * The catalog photo is server-managed: PUT /resources/:id/image stores it and
 * sets `imageUrl`, replacing any previous one. jpg/jpeg/png only, and the
 * resource must already exist — so this is separate from create and update.
 */
export async function uploadResourceImageAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = formData.get("id") as string
    if (!id) return { success: false, error: "Resource ID is required" }

    const file = formData.get("file")
    if (!(file instanceof File) || file.size === 0) {
      return { success: false, error: "Choose an image to upload" }
    }

    await uploadResourceImage(id, { file })
    revalidatePath("/space/resources")
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to upload the image")
  }
}

export async function deleteResourceImageAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = formData.get("id") as string
    if (!id) return { success: false, error: "Resource ID is required" }

    await deleteResourceImage(id)
    revalidatePath("/space/resources")
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to remove the image")
  }
}
