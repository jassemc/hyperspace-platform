"use server"

import { revalidatePath } from "next/cache"
import { type ActionState, num, problem, text, textOrNull } from "@/lib/action-state"
import { createPlanCategory, updatePlanCategory } from "@/lib/service"
import type { UpdatePlanCategoryDto } from "@/lib/service/HsService"
import { toSlug } from "@/lib/slug"

function revalidate() {
  revalidatePath("/settings/plan-categories")
  revalidatePath("/space/plan")
}

export async function createPlanCategoryAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const name = text(formData, "name")
    if (!name) return { success: false, error: "Give it a name." }
    const slug = toSlug(text(formData, "slug") ?? name)
    if (!slug) return { success: false, error: "Fill in the name used by the website, in Latin letters." }

    await createPlanCategory({
      name,
      slug,
      description: text(formData, "description"),
      sortOrder: num(formData, "sortOrder"),
    })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The category could not be saved.")
  }
}

export async function updatePlanCategoryAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The category is missing. Reload the page." }
    const slug = text(formData, "slug")

    const data = {
      name: text(formData, "name"),
      slug: slug ? toSlug(slug) || undefined : undefined,
      description: textOrNull(formData, "description"),
      sortOrder: num(formData, "sortOrder"),
    }
    await updatePlanCategory(id, data as UpdatePlanCategoryDto)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The category could not be saved.")
  }
}
