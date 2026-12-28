"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { type ActionState, problem, text, textOrNull } from "@/lib/action-state"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { createResourceType, updateResourceType } from "@/lib/service"
import { toSlug } from "@/lib/slug"
import { TYPE_USES } from "./type-use"

/** Undefined for a type whose settings are none of the choices, which leaves them alone. */
const chosenUse = (formData: FormData) => TYPE_USES.find(({ value }) => value === text(formData, "use"))?.flags

function revalidate() {
  revalidateTag(STATS_CACHE_TAGS.resourceTypes)
  revalidatePath("/settings/resource-types")
  revalidatePath("/space/resources")
}

export async function createResourceTypeAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const name = text(formData, "name")
    const use = chosenUse(formData)
    if (!name) return { success: false, error: "Give it a name." }
    if (!use) return { success: false, error: "Choose how it is used." }
    const slug = toSlug(text(formData, "slug") ?? name)
    if (!slug) return { success: false, error: "Fill in the slug, in Latin letters." }

    await createResourceType({ name, slug, icon: text(formData, "icon"), ...use })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The room type could not be saved.")
  }
}

export async function updateResourceTypeAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The room type is missing. Reload the page." }
    const slug = text(formData, "slug")

    await updateResourceType(id, {
      name: text(formData, "name"),
      slug: slug ? toSlug(slug) || undefined : undefined,
      // Null takes it off.
      icon: textOrNull(formData, "icon"),
      ...chosenUse(formData),
    })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The room type could not be saved.")
  }
}
