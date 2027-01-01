"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { changeVisitPerson, checkIn, checkOut, deleteCheckin, getCheckoutTerms, getCorrectionTerms, updateCheckin } from "@/lib/service"
import { addPerson, type AddedPerson } from "@/components/form/add-person"
import { postedPerson } from "@/components/form/new-person"
import { primaryTimeZone } from "@/lib/locations"
import { problem, text, type ActionState } from "@/lib/action-state"
import type { CorrectionTermsDto, CreateCheckinDto, UpdateCheckinDto } from "@/lib/service/HsService"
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

/** Let in for free, or undefined when their plan covers it. */
const forced = (formData: FormData): ForceKind | undefined =>
  FORCE_KINDS.find((kind) => kind === text(formData, "force"))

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
      force: forced(formData),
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

/** The same visit for somebody else, by their own plan and credits. A refusal changes nothing. */
export async function changeVisitPersonAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const memberId = text(formData, "memberId")
    if (!id || !memberId) return { success: false, error: "Choose a person" }

    await changeVisitPerson(id, { memberId, force: forced(formData) })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to change the person")
  }
}

/** What corrected times cost, asked before they are saved. Null when it could not be read. */
export async function correctionTermsAction(id: string, times: UpdateCheckinDto): Promise<CorrectionTermsDto | null> {
  try {
    return await getCorrectionTerms({ id, ...times })
  } catch (error) {
    console.error("Failed to read what corrected times cost", error)
    return null
  }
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
