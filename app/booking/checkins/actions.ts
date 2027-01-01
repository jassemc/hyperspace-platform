"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { checkIn, checkOut, deleteCheckin, getCheckoutTerms, updateCheckin } from "@/lib/service"
import { addPerson, type AddedPerson } from "@/components/form/add-person"
import { postedPerson } from "@/components/form/new-person"
import { primaryTimeZone } from "@/lib/locations"
import { problem, text, type ActionState } from "@/lib/action-state"
import type { CreateCheckinDto } from "@/lib/service/HsService"
import type { LeavingTerms } from "./leaving"

type ForceKind = NonNullable<CreateCheckinDto["force"]>
const FORCE_KINDS: ForceKind[] = ["visitor", "trial"]

/**
 * An ISO instant the form already converted from the user's local time —
 * a bare `datetime-local` value parsed here would take the server's zone.
 */
function instant(formData: FormData, field: string): string | undefined {
  const raw = text(formData, field)
  if (!raw) return undefined
  const date = new Date(raw)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

function revalidate() {
  revalidatePath("/today")
  revalidatePath("/booking/checkins")
  revalidatePath("/community/passes")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  // A visit can be charged.
  revalidateTag(STATS_CACHE_TAGS.charges)
}

export interface CheckInState extends ActionState {
  /** Added for this visit, so a second try after a refusal does not add them again. */
  added?: AddedPerson
  /** The new person is on record, only their visit was refused. */
  onRecord?: boolean
}

export async function checkInAction(
  prevState: CheckInState,
  formData: FormData
): Promise<CheckInState> {
  let added = prevState.added
  let onRecord = false
  try {
    const person = postedPerson(formData)
    if (person) {
      added = await addPerson(person, added)
      onRecord = true
      revalidatePath("/community/members")
      revalidateTag(STATS_CACHE_TAGS.members)
    }
    const memberId = person ? added?.memberId : text(formData, "memberId")
    if (!memberId) return { success: false, error: "Choose a person", added }

    const force = text(formData, "force")

    const data: CreateCheckinDto = {
      memberId,
      // Optional when exactly one active location exists.
      locationId: text(formData, "locationId"),
      // Staff may record a past visit: from is the visit's own instant,
      // to closes it in the same call.
      checkedInAt: instant(formData, "checkedInAt"),
      checkedOutAt: instant(formData, "checkedOutAt"),
      // Staff-only override recording a visitor or trial visit with no
      // entitlement or credit behind it.
      force: FORCE_KINDS.includes(force as ForceKind) ? (force as ForceKind) : undefined,
    }

    await checkIn(data)
    revalidate()
    return { success: true }
  } catch (error) {
    return { ...problem(error, "Failed to check in"), added, onRecord }
  }
}

export async function checkOutAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Check-in ID is required" }

    // Without a time they leave now.
    await checkOut(id, { checkedOutAt: instant(formData, "checkedOutAt") })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to check out")
  }
}

/** Another arrival, or another end for a visit that is over. */
export async function correctVisitAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const checkedInAt = instant(formData, "checkedInAt")
    const checkedOutAt = instant(formData, "checkedOutAt")
    if (!id || !(checkedInAt || checkedOutAt)) return { success: false, error: "Change a time first" }

    await updateCheckin(id, { ...(checkedInAt && { checkedInAt }), ...(checkedOutAt && { checkedOutAt }) })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to correct the visit")
  }
}

/** Gives back the credits it used. */
export async function deleteVisitAction(id: string): Promise<ActionState> {
  try {
    await deleteCheckin(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to delete the visit")
  }
}

export interface ChangePersonState extends ActionState {
  /** Checked in by an earlier try that could not delete the old visit, so the next one only does that. */
  checkedIn?: string
}

/**
 * The same visit for somebody else. They are checked in first, by their own plan
 * and credits: if that is refused, the old visit is still there.
 */
export async function changeVisitPersonAction(
  prevState: ChangePersonState,
  formData: FormData
): Promise<ChangePersonState> {
  const id = text(formData, "id")
  const memberId = text(formData, "memberId")
  if (!id || !memberId) return { success: false, error: "Choose a person" }

  const force = text(formData, "force")
  try {
    if (prevState.checkedIn !== memberId) {
      await checkIn({
        memberId,
        locationId: text(formData, "locationId"),
        checkedInAt: instant(formData, "checkedInAt"),
        checkedOutAt: instant(formData, "checkedOutAt"),
        force: FORCE_KINDS.includes(force as ForceKind) ? (force as ForceKind) : undefined,
      })
    }
  } catch (error) {
    return problem(error, "Failed to check them in")
  }

  const removed = await deleteVisitAction(id)
  if (removed.success || removed.problemType === "checkin_not_found") {
    revalidate()
    return { success: true }
  }
  return { success: false, checkedIn: memberId, error: "They are checked in, but the old visit is still there. Save again to delete it." }
}

/** What leaving costs a visit, asked before it is saved. Null when it could not be read. */
export async function leavingTermsAction(id: string): Promise<LeavingTerms | null> {
  try {
    const [terms, timeZone] = await Promise.all([getCheckoutTerms(id), primaryTimeZone()])
    return { ...terms, timeZone }
  } catch (error) {
    console.error("Failed to read what a visit costs", error)
    return null
  }
}
