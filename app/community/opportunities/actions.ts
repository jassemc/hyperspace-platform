"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { postedDiscounts } from "@/components/form/chosen-discounts"
import { postedPerson } from "@/components/form/new-person"
import { type ActionState, num, problem, text } from "@/lib/action-state"
import { createOpportunity, getListOpportunities, onboardLead, quoteOnboarding, updateOpportunity } from "@/lib/service"
import { postedBookings } from "../memberships/credit-booking-options"
import { keepDoubt, withDiscountWords } from "../memberships/membership-problems"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import type {
  CreateOpportunityDto,
  MembershipQuoteDto,
  OnboardingQuoteDto,
  OnboardingResultDto,
  OpportunityDto,
  OpportunityInterest,
  OpportunityStage,
  RequestedExtraDto,
  UpdateOpportunityDto,
} from "@/lib/service/HsService"

/** Whether the new membership also got its room. */
export type OnboardState = ActionState & { roomGiven?: boolean }

/**
 * An update distinguishes "leave it" from "empty it": a field the form never
 * carried is undefined and stays untouched, while one the user cleared is null
 * and is wiped. Without this an emptied box silently kept its old value.
 */
function clearable<T>(formData: FormData, field: string, value: T | undefined) {
  if (value !== undefined) return value
  return formData.has(field) ? null : undefined
}

/** Open opportunities feed member and company status, so the tags move together. */
function revalidate() {
  revalidatePath("/today")
  // A new opportunity can bring a new person.
  revalidatePath("/community/members")
  revalidatePath("/community/opportunities")
  revalidateTag("stats:opportunities")
  revalidateTag("stats:members")
  revalidateTag("stats:companies")
}

/**
 * The form posts the chosen extras as JSON (id, name, price, VAT): the
 * opportunity stores them by value, as a website request does. Absent leaves
 * what it already has.
 */
function requestedExtras(formData: FormData): RequestedExtraDto[] | undefined {
  const raw = text(formData, "requestedExtras")
  if (raw === undefined) return undefined
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as RequestedExtraDto[]) : undefined
  } catch {
    return undefined
  }
}

function opportunityFields(formData: FormData) {
  return {
    memberId: text(formData, "memberId"),
    interest: text(formData, "interest") as OpportunityInterest | undefined,
    stage: text(formData, "stage") as OpportunityStage | undefined,
    expectedValue: clearable(formData, "expectedValue", num(formData, "expectedValue")),
    source: clearable(formData, "source", text(formData, "source")),
    notes: clearable(formData, "notes", text(formData, "notes")),
    lostReason: clearable(formData, "lostReason", text(formData, "lostReason")),
    requestedPlanId: clearable(
      formData,
      "requestedPlanId",
      text(formData, "requestedPlanId")
    ),
    requestedResourceId: clearable(
      formData,
      "requestedResourceId",
      text(formData, "requestedResourceId")
    ),
    requestedPlanPriceHt: clearable(
      formData,
      "requestedPlanPriceHt",
      num(formData, "requestedPlanPriceHt")
    ),
    requestedExtras: requestedExtras(formData),
    requestedDiscountCode: clearable(
      formData,
      "requestedDiscountCode",
      text(formData, "requestedDiscountCode")
    ),
    requestedDate: clearable(formData, "requestedDate", text(formData, "requestedDate")),
    requestedEndDate: clearable(
      formData,
      "requestedEndDate",
      text(formData, "requestedEndDate")
    ),
  }
}

/**
 * One opportunity for the panel. The API reads them only as a list, so it is
 * looked for among those of the member, or among all of them from a bare link.
 */
export async function openOpportunityAction(id: string, memberId?: string): Promise<OpportunityDto | null> {
  const all = await loadOrNull(
    "the opportunity",
    allPages<OpportunityDto>((page) => getListOpportunities({ ...page, sort: "DESC", memberId })),
  )
  return all?.find((opportunity) => opportunity.id === id) ?? null
}

export async function createOpportunityAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const fields = opportunityFields(formData)

    const newPerson = postedPerson(formData)

    if (!fields.memberId && !newPerson) return { success: false, error: "Choose a person." }
    if (!fields.interest) return { success: false, error: "Choose what they are interested in." }

    const data: CreateOpportunityDto = {
      ...fields,
      // Nothing to clear on a lead that does not exist yet.
      expectedValue: fields.expectedValue ?? undefined,
      source: fields.source ?? undefined,
      notes: fields.notes ?? undefined,
      lostReason: fields.lostReason ?? undefined,
      requestedPlanId: fields.requestedPlanId ?? undefined,
      requestedResourceId: fields.requestedResourceId ?? undefined,
      requestedPlanPriceHt: fields.requestedPlanPriceHt ?? undefined,
      requestedDiscountCode: fields.requestedDiscountCode ?? undefined,
      requestedDate: fields.requestedDate ?? undefined,
      requestedEndDate: fields.requestedEndDate ?? undefined,
      memberId: fields.memberId,
      newPerson,
      interest: fields.interest,
      // Required by the schema; an opportunity always carries a list.
      requestedExtras: fields.requestedExtras ?? [],
    }

    await createOpportunity(data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The opportunity could not be saved.")
  }
}

export async function updateOpportunityAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The opportunity is missing. Reload the page." }

    const data: UpdateOpportunityDto = opportunityFields(formData)
    // Someone may have closed it since the form was opened.
    if (data.stage === text(formData, "previousStage")) delete data.stage

    await updateOpportunity(id, data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The opportunity could not be saved.")
  }
}

/**
 * Converts the lead: the opportunity says what was sold, this says when it
 * starts. Anything else about the deal is changed by updating the opportunity
 * first — the endpoint refuses fields that would contradict it.
 */
export async function onboardLeadAction(prevState: OnboardState, formData: FormData): Promise<OnboardState> {
  try {
    const opportunityId = text(formData, "opportunityId")
    const startsAt = text(formData, "startsAt")
    if (!opportunityId) return { success: false, error: "The opportunity is missing. Reload the page." }
    if (!startsAt) return { success: false, error: "Choose a first day." }

    // The API gives the room the opportunity names, and takes none of its own,
    // so the choice is written there first. Always: a refused try has left its own there.
    const requestedResourceId = text(formData, "requestedResourceId") ?? null
    if (requestedResourceId || !formData.has("keepRequestedRoom")) {
      await updateOpportunity(opportunityId, { requestedResourceId })
    }

    const result = (await onboardLead({
      opportunityId,
      startsAt,
      endsAt: text(formData, "endsAt"),
      discounts: postedDiscounts(formData),
      creditBookingIds: postedBookings(formData),
    })) as OnboardingResultDto

    revalidate()
    revalidatePath("/community/memberships")
    revalidatePath("/space/resources")
    revalidateTag("stats:memberships")
    revalidateTag(STATS_CACHE_TAGS.charges)
    return { success: true, roomGiven: Boolean(result?.assignment) }
  } catch (error) {
    const unsure = "No clear answer came back, so the membership may or may not be made. Look at the person’s page before you try again."
    const refused = withDiscountWords(problem(error, "The membership could not be created."))
    const state = {
      ...refused,
      ...(refused.problemType === "opportunity_already_closed" && { error: "This opportunity is already closed. Set its stage back to an open one first." }),
      ...(mayBeSaved(error) && { error: unsure, unsure: true }),
    }
    return keepDoubt(state, prevState.unsure)
  }
}

/**
 * The convert form's live price (backend #56): what converting this
 * lead would charge, with the discounts as the form has them now. A
 * refusal (a discount that cannot be used, closed lead) comes back as text,
 * not a thrown error — a thrown server-action error reaches the browser
 * stripped of its message in production, and the reason is the point.
 */
export async function quoteOnboardingAction(
  input: OnboardingQuoteDto
): Promise<{ quote?: MembershipQuoteDto; error?: string; problemType?: string }> {
  try {
    return { quote: (await quoteOnboarding(input)) as MembershipQuoteDto }
  } catch (error) {
    // The bare RFC 9457 detail, or our own words for a discount, not
    // the client's "Status Code 422: …" message.
    const { error: reason, problemType } = withDiscountWords(problem(error, "The price could not be worked out."))
    return { error: reason, problemType }
  }
}
