"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { refreshBilling } from "@/app/billing/refresh"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import {
  addMembershipDiscount,
  createMembership,
  listCoverableBookings,
  updateMembership,
  cancelMembership,
  renewMembership,
  pauseMembership,
  resumeMembership,
  returnMembershipDeposit,
  changeMembershipPlan,
  changeMembershipPrice,
  dropMembershipPlanChange,
  previewMembershipDiscount,
  previewMembershipPlanChange,
  previewMembershipPriceChange,
  quoteMembership,
  removeMembershipDiscount,
} from "@/lib/service"
import type {
  ChangePlanDto,
  ChangePriceDto,
  CoverableBookingDto,
  CoverableBookingsQueryDto,
  CreateMembershipDto,
  CreateMembershipPauseDto,
  DiscountPreviewDto,
  GivenDiscountDto,
  MembershipDto,
  MembershipQuoteDto,
  PlanChangeDto,
  QuoteMembershipDto,
  ResumeMembershipDto,
  UpdateMembershipDto,
} from "@/lib/service/HsService"
import { type ActionState, problem, text, clearableText, num, textList } from "@/lib/action-state"
import { billSale } from "@/app/billing/bill-sale"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { REFUND_METHODS } from "@/app/billing/invoices/payment-methods"
import type { Unfinished } from "@/app/billing/sale-steps"
import { addPerson, type AddedPerson } from "@/components/form/add-person"
import { postedDiscounts } from "@/components/form/chosen-discounts"
import type { SaleDocument } from "@/components/form/document"
import { postedPerson } from "@/components/form/new-person"
import { asEnum } from "@/lib/search-params"
import { chosenBookings, postedBookings } from "./credit-booking-options"
import { depositAmount, uninvoicedChargesHref } from "./deposit-return"
import { membershipCustomer, payerOf } from "./membership-customer"
import { keepDoubt, withDiscountChangeWords, withDiscountWords } from "./membership-problems"


function revalidate() {
  revalidatePath("/today")
  revalidatePath("/community/memberships")
  revalidatePath("/community/passes")
  revalidatePath("/community/memberships/[id]", "page")
  revalidatePath("/community/members")
  revalidatePath("/community/companies")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
  revalidateTag("stats:memberships")
  // A sale can win opportunities.
  revalidatePath("/community/opportunities")
  revalidateTag("stats:opportunities")
  // Member/company status derive from memberships.
  revalidateTag("stats:members")
  revalidateTag("stats:companies")
  // A sale, a renewal or a deposit given back adds charges.
  revalidateTag(STATS_CACHE_TAGS.charges)
}

/** What decides which credits a sale brings. */
export type SaleTerms = Omit<CoverableBookingsQueryDto, "creditBookingIds">

/**
 * The confirmed bookings this sale could pay for, sharing the credits among
 * those not left out. Null when they cannot be worked out.
 */
export async function coverableBookingsAction(terms: SaleTerms, leftOut: string[]): Promise<CoverableBookingDto[] | null> {
  try {
    const all = (await listCoverableBookings(terms)) as CoverableBookingDto[]
    const chosen = chosenBookings(all, leftOut)
    if (chosen.length === all.length) return all
    return (await listCoverableBookings({ ...terms, creditBookingIds: chosen })) as CoverableBookingDto[]
  } catch (error) {
    console.error("Failed to work out the bookings a plan could pay for", error)
    return null
  }
}

/** The posted tick, or undefined when the form has none: the API then decides, or leaves it as it is. */
const postedAutoRenew = (formData: FormData) => (formData.has("autoRenew") ? formData.get("autoRenew") === "true" : undefined)

export interface CreatedMembershipState extends ActionState {
  /** Added for this sale, so a second try after a refusal does not add them again. */
  added?: AddedPerson
  /** The membership is made although its billing failed: creating it again would charge twice. */
  made?: ReturnType<typeof payerOf> & { unfinished: Unfinished[] }
}

export async function createMembershipAction(
  prevState: CreatedMembershipState,
  formData: FormData
): Promise<CreatedMembershipState> {
  let added = prevState.added
  // Who was added for the sale stays with every refusal, or the next try would add them again.
  const refused = (error: string): CreatedMembershipState => ({ success: false, error, ...(added && { added }) })
  try {
    const document = asEnum<SaleDocument>(text(formData, "document"), ["invoice", "ticket"]) ?? "later"
    const method = asEnum(text(formData, "method"), REFUND_METHODS.map(({ value }) => value))
    const planId = text(formData, "planId")
    const startsAt = text(formData, "startsAt")
    const discounts = postedDiscounts(formData)
    const person = postedPerson(formData)

    if (!planId) return refused("Select a plan")
    if (!startsAt) return refused("Start date is required")
    if (document === "ticket" && !method) return refused("Choose how it is paid.")
    if (person) added = await addPerson(person, added)
    const customer = membershipCustomer({
      memberId: person ? added?.memberId : text(formData, "memberId"),
      companyId: text(formData, "companyId"),
      billTo: text(formData, "billTo"),
    })
    if (!customer) return refused("Choose a person or a company")
    const payer = payerOf(customer)

    const data: CreateMembershipDto = {
      ...customer,
      planId,
      startsAt,
      endsAt: text(formData, "endsAt"),
      autoRenew: postedAutoRenew(formData),
      notes: text(formData, "notes"),
      name: text(formData, "name"),
      // Both override the plan's catalog values for this membership only.
      priceHt: num(formData, "priceHt"),
      deposit: num(formData, "deposit"),
      setupFee: num(formData, "setupFee"),
      extraIds: formData.getAll("extraIds").map(String).filter(Boolean),
      discounts,
      creditBookingIds: postedBookings(formData),
      wonOpportunityIds: textList(formData, "wonOpportunityIds"),
    }

    const { id: membershipId } = (await createMembership(data)) as MembershipDto
    const unfinished = await billSale({ ...payer, membershipId, document, method, reference: text(formData, "reference") })
    revalidate()
    if (document !== "later") refreshBilling()
    return unfinished.length === 0 ? { success: true } : { success: false, made: { ...payer, unfinished } }
  } catch (error) {
    const unsure = "No clear answer came back, so the membership may or may not be made. Look at the customer’s page before you try again."
    const state = { ...withDiscountWords(problem(error, "Failed to create membership")), ...(mayBeSaved(error) && { error: unsure, unsure: true }), ...(added && { added }) }
    return keepDoubt(state, prevState.unsure)
  }
}

/**
 * Only the label, notes, end date and automatic renewal; discounts are added and removed one by
 * one, and the other terms live in the plan snapshot.
 */
export async function updateMembershipAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Membership ID is required" }

    const data: UpdateMembershipDto = {
      name: text(formData, "name"),
      notes: clearableText(formData, "notes"),
      // A submitted-but-blank date means "open-ended", omitted means
      // "leave it alone". No notice period applies — see the dialog.
      endsAt: formData.has("endsAt") ? (text(formData, "endsAt") ?? null) : undefined,
      autoRenew: postedAutoRenew(formData),
    }

    await updateMembership(id, data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to update membership")
  }
}

export async function cancelMembershipAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Membership ID is required" }

    await cancelMembership(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to cancel membership")
  }
}

export async function renewMembershipAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Membership ID is required" }

    await renewMembership(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to renew membership")
  }
}

export async function pauseMembershipAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const startsAt = text(formData, "startsAt")
    if (!id) return { success: false, error: "Membership ID is required" }
    if (!startsAt) return { success: false, error: "A pause needs a start date" }

    const data: CreateMembershipPauseDto = {
      startsAt,
      endsAt: text(formData, "endsAt"),
      reason: text(formData, "reason"),
    }
    await pauseMembership(id, data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to pause membership")
  }
}

export async function resumeMembershipAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Membership ID is required" }

    const data: ResumeMembershipDto = { endsAt: text(formData, "endsAt") }
    await resumeMembership(id, data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to resume membership")
  }
}

/** `chargesHref` is where the new lines wait to be invoiced; `held` is what stays on the membership. */
export type DepositReturnState = ActionState & { returnedTtc?: number; held?: number; chargesHref?: string }

export async function returnDepositAction(prevState: DepositReturnState, formData: FormData): Promise<DepositReturnState> {
  try {
    const id = text(formData, "id")
    const amount = num(formData, "amountHt")
    const held = num(formData, "held")
    if (!id) return { success: false, error: "The deposit could not be given back. Reload and try again." }
    if (amount === undefined || amount <= 0) return { success: false, error: "Type an amount above 0." }

    const { charges, depositHeldHt } = await returnMembershipDeposit(id, {
      amountHt: held === undefined ? amount : depositAmount(amount, held),
    })
    revalidate()
    revalidatePath("/billing/charges")
    const returnedTtc = -charges.reduce((sum, { amountHt, vat }) => sum + amountHt + vat, 0)
    return { success: true, returnedTtc, held: depositHeldHt, chargesHref: uninvoicedChargesHref(charges) }
  } catch (error) {
    return problem(error, "The deposit could not be given back.")
  }
}

/** What a sale would charge. The reason it cannot be priced comes back as a value, since a thrown one loses its message. */
export async function quoteMembershipAction(input: QuoteMembershipDto): Promise<{ quote?: MembershipQuoteDto; error?: string; problemType?: string }> {
  try {
    return { quote: (await quoteMembership(input)) as MembershipQuoteDto }
  } catch (error) {
    const { error: reason, problemType } = withDiscountWords(problem(error, "The price could not be worked out."))
    return { error: reason, problemType }
  }
}

export type PlanChangeState = ActionState & { change?: PlanChangeDto }

async function previewed(answer: Promise<PlanChangeDto>): Promise<PlanChangeState> {
  try {
    return { success: true, change: await answer }
  } catch (error) {
    return withDiscountWords(problem(error, "The change could not be worked out. Try again."))
  }
}

async function changed(answer: Promise<PlanChangeDto>, fallback: string): Promise<PlanChangeState> {
  try {
    const change = await answer
    revalidate()
    revalidatePath("/billing/charges")
    revalidatePath("/billing/invoices")
    return { success: true, change }
  } catch (error) {
    // A change that starts now can give free time, so a second try could count double.
    const unsure = "No clear answer came back, so the change may or may not be saved. Reload the page before you try again."
    return { ...withDiscountWords(problem(error, fallback)), ...(mayBeSaved(error) && { error: unsure, unsure: true }) }
  }
}

/** What a change of plan would do. Saves nothing. */
export async function previewPlanChangeAction(id: string, terms: ChangePlanDto): Promise<PlanChangeState> {
  return previewed(previewMembershipPlanChange(id, terms))
}

export async function changePlanAction(id: string, terms: ChangePlanDto): Promise<PlanChangeState> {
  return changed(changeMembershipPlan(id, terms), "The plan could not be changed.")
}

/** What a change of price would do. Saves nothing. */
export async function previewPriceChangeAction(id: string, terms: ChangePriceDto): Promise<PlanChangeState> {
  return previewed(previewMembershipPriceChange(id, terms))
}

export async function changePriceAction(id: string, terms: ChangePriceDto): Promise<PlanChangeState> {
  return changed(changeMembershipPrice(id, terms), "The price could not be changed.")
}

export type DiscountPreviewState = ActionState & { preview?: DiscountPreviewDto }

/** The next bill with one more discount. Saves nothing. */
export async function previewDiscountAction(id: string, given: GivenDiscountDto): Promise<DiscountPreviewState> {
  try {
    return { success: true, preview: (await previewMembershipDiscount(id, given)) as DiscountPreviewDto }
  } catch (error) {
    return withDiscountChangeWords(problem(error, "The next bill could not be worked out. Try again."))
  }
}

export async function addDiscountAction(id: string, given: GivenDiscountDto): Promise<ActionState> {
  try {
    await addMembershipDiscount(id, given)
    revalidate()
    return { success: true }
  } catch (error) {
    // Free time can be given twice, so a second try could count double.
    const unsure = "No clear answer came back, so the discount may or may not be added. Reload the page before you try again."
    return { ...withDiscountChangeWords(problem(error, "The discount could not be added.")), ...(mayBeSaved(error) && { error: unsure, unsure: true }) }
  }
}

/** `rowId` is the membership's own copy, not the discount. */
export async function removeDiscountAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    const rowId = text(formData, "rowId")
    if (!id || !rowId) return { success: false, error: "The discount could not be removed. Reload the page and try again." }

    await removeMembershipDiscount(id, rowId)
    revalidate()
    return { success: true }
  } catch (error) {
    return withDiscountChangeWords(problem(error, "The discount could not be removed."))
  }
}

export async function dropPlanChangeAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Membership ID is required" }

    await dropMembershipPlanChange(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The planned change could not be dropped.")
  }
}
