"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, problem, text, textOrNull } from "@/lib/action-state"
import { createAmenity, updateAmenity } from "@/lib/service"
import type { UpdateAmenityDto } from "@/lib/service/HsService"
import { toSlug } from "@/lib/slug"

export async function createAmenityAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const name = text(formData, "name")
    if (!name) return { success: false, error: "Give it a name." }
    const slug = toSlug(text(formData, "slug") ?? name)
    if (!slug) return { success: false, error: "Fill in the name used by the website, in Latin letters." }

    await createAmenity({ name, slug, icon: text(formData, "icon") })
    revalidatePath("/settings/amenities")
    return { success: true }
  } catch (error) {
    return problem(error, "The amenity could not be saved.")
  }
}

export async function updateAmenityAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The amenity is missing. Reload the page." }
    const slug = text(formData, "slug")

    // An emptied field goes as null: the API leaves a missing one as it was.
    const data = {
      name: text(formData, "name"),
      slug: slug ? toSlug(slug) || undefined : undefined,
      icon: textOrNull(formData, "icon"),
    }
    await updateAmenity(id, data as UpdateAmenityDto)
    revalidatePath("/settings/amenities")
    return { success: true }
  } catch (error) {
    return problem(error, "The amenity could not be saved.")
  }
}
