"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { type ActionState, num, problem, text } from "@/lib/action-state"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { createLocation, updateLocation } from "@/lib/service"
import type { AddressDto, UpdateLocationDto } from "@/lib/service/HsService"
import { hoursProblem, readClosedDays, readHours } from "./opening-hours"

/** Undefined when every part is empty. */
function address(formData: FormData): AddressDto | undefined {
  const value: AddressDto = {
    country: text(formData, "country"),
    state: text(formData, "state"),
    city: text(formData, "city"),
    street: text(formData, "street"),
    zip: text(formData, "zip"),
    formattedAddress: text(formData, "formattedAddress"),
    latitude: num(formData, "latitude"),
    longitude: num(formData, "longitude"),
  }
  return Object.values(value).some((part) => part !== undefined) ? value : undefined
}

function locationFields(formData: FormData) {
  return {
    name: text(formData, "name"),
    address: address(formData),
    timezone: text(formData, "timezone"),
    openingHours: readHours(text(formData, "openingHours") ?? ""),
    closedDays: readClosedDays(text(formData, "closedDays") ?? ""),
    active: formData.get("active") === "on",
  }
}

export async function createLocationAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const { name, ...fields } = locationFields(formData)
    if (!name) return { success: false, error: "Give it a name." }
    const wrongHours = hoursProblem(fields.openingHours ?? {})
    if (wrongHours) return { success: false, error: wrongHours }

    await createLocation({ name, ...fields })
    revalidateTag(STATS_CACHE_TAGS.locations)
    revalidatePath("/settings/locations")
    return { success: true }
  } catch (error) {
    return problem(error, "The location could not be saved.")
  }
}

export async function updateLocationAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The location is missing. Reload the page." }
    const fields = locationFields(formData)
    const wrongHours = hoursProblem(fields.openingHours ?? {})
    if (wrongHours) return { success: false, error: wrongHours }

    // An emptied address goes as null: the API leaves a missing one as it was.
    const data = { ...fields, address: fields.address ?? null }
    await updateLocation(id, data as UpdateLocationDto)
    revalidateTag(STATS_CACHE_TAGS.locations)
    revalidatePath("/settings/locations")
    return { success: true }
  } catch (error) {
    return problem(error, "The location could not be saved.")
  }
}
