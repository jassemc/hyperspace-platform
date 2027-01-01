"use server"

import { billSale } from "@/app/billing/bill-sale"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { refreshPages } from "@/lib/refresh-pages"
import { unfinishedBy, type Unfinished } from "@/app/billing/sale-steps"
import { addPerson, type AddedPerson } from "@/components/form/add-person"
import { postedDiscounts } from "@/components/form/chosen-discounts"
import { postedPerson } from "@/components/form/new-person"
import { DESK_METHODS } from "@/components/form/document"
import { problem, text, textList, type ActionState } from "@/lib/action-state"
import { businessToday } from "@/lib/format"
import { primaryLocation } from "@/lib/locations"
import { asEnum } from "@/lib/search-params"
import { checkIn, createMembership } from "@/lib/service"
import { keepDoubt, withDiscountWords } from "../memberships/membership-problems"
import type { LocationDto, MembershipDto, PaymentMethod } from "@/lib/service/HsService"

export interface SaleState extends ActionState {
  /** Added for this sale, so a second try after a refusal does not add them again. */
  added?: AddedPerson
  /** The pass is sold although a later step failed: selling again would charge twice. */
  sold?: { memberId: string; unfinished: Unfinished[] }
}

/**
 * Sells a pass that starts today, bills it, takes the money and checks the
 * person in. The API has no single call for it: once the pass is sold, a step
 * that fails is reported and the ones that do not need it go on.
 */
export async function sellPassAction(previous: SaleState, formData: FormData): Promise<SaleState> {
  const planId = text(formData, "planId")
  // Anything but a ticket is an invoice: a pass is never billed later.
  const document = text(formData, "document") === "ticket" ? "ticket" : "invoice"
  const method = text(formData, "method") as PaymentMethod | undefined
  const person = postedPerson(formData)
  let added = previous.added
  let memberId = text(formData, "memberId")
  let membership: MembershipDto
  // Read before the sale: a failure after it would lose the pass that is sold.
  let location: LocationDto | null

  try {
    if (!planId) return { ...previous, success: false, error: "Choose a pass." }
    if (document === "ticket" && !asEnum(method, DESK_METHODS.map(({ value }) => value))) return { ...previous, success: false, error: "Choose how it is paid." }
    const discounts = postedDiscounts(formData)
    if (person) {
      added = await addPerson(person, added)
      memberId = added.memberId
    }
    if (!memberId) return { ...previous, success: false, error: "Choose who buys it." }
    location = await primaryLocation()
    membership = (await createMembership({
      memberId,
      planId,
      startsAt: businessToday(location?.timezone),
      extraIds: [],
      discounts,
      wonOpportunityIds: textList(formData, "wonOpportunityIds"),
    })) as MembershipDto
  } catch (error) {
    const unsure = "No clear answer came back, so the pass may or may not be sold. Look at the person’s page before you try again."
    const state = { ...withDiscountWords(problem(error, "The pass could not be sold.")), ...(mayBeSaved(error) && { error: unsure, unsure: true }), added }
    return keepDoubt(state, previous.unsure)
  }

  const unfinished = await billSale({ memberId, membershipId: membership.id, document, method, reference: text(formData, "reference") })
  if (formData.has("checkIn")) {
    await checkIn({ memberId, locationId: location?.id }).catch((error) =>
      unfinished.push(unfinishedBy("check-in", error))
    )
  }

  refreshPages("opportunities")
  return unfinished.length === 0 ? { success: true } : { success: false, sold: { memberId, unfinished } }
}
