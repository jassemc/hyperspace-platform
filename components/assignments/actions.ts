"use server"

import { revalidatePath } from "next/cache"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import { createAssignment, deleteAssignment, endAssignment, relocateAssignment } from "@/lib/service"
import type { CreateAssignmentDto } from "@/lib/service/HsService"
import { type ActionState, problem, text } from "@/lib/action-state"

/**
 * Assignments surface inside the membership and resource dialogs, and a
 * resource's derived status moves with them, so every page that renders
 * either list refreshes.
 */
function revalidate() {
  revalidatePath("/community/memberships")
  revalidatePath("/space/resources")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
}

export async function createAssignmentAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const resourceId = text(formData, "resourceId")
    const membershipId = text(formData, "membershipId")
    const startsAt = text(formData, "startsAt")

    if (!resourceId) return { success: false, error: "Choose a room." }
    if (!membershipId) return { success: false, error: "Choose a membership." }
    if (!startsAt) return { success: false, error: "Choose a first day." }

    const data: CreateAssignmentDto = {
      resourceId,
      membershipId,
      startsAt,
      // Omitted for an open-ended assignment.
      endsAt: text(formData, "endsAt"),
      notes: text(formData, "notes"),
    }

    await createAssignment(data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The room could not be given.")
  }
}

/** `endsAt` is exclusive — the assignment's last active day is the day before. */
export async function endAssignmentAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const endsAt = text(formData, "endsAt")

    if (!id) return { success: false, error: "This could not be found. Reload the page." }
    if (!endsAt) return { success: false, error: "Choose a day." }

    await endAssignment(id, { endsAt })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "This could not be saved.")
  }
}

/** Until its first day is over; the API keeps the others as history. */
export async function removeAssignmentAction(id: string): Promise<ActionState> {
  try {
    await deleteAssignment(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "This could not be removed.")
  }
}

/** Closes the current assignment and opens one on the destination resource. */
export async function relocateAssignmentAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const resourceId = text(formData, "resourceId")
    const effectiveDate = text(formData, "effectiveDate")

    if (!id) return { success: false, error: "This could not be found. Reload the page." }
    if (!resourceId) return { success: false, error: "Choose a room." }
    if (!effectiveDate) return { success: false, error: "Choose a first day." }

    await relocateAssignment(id, { resourceId, effectiveDate })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The move could not be saved.")
  }
}
