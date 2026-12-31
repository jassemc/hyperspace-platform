"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { billSale } from "@/app/billing/bill-sale"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { unfinishedBy, type Unfinished } from "@/app/billing/sale-steps"
import { addPerson, type AddedPerson } from "@/components/form/add-person"
import { postedPerson } from "@/components/form/new-person"
import { problem, text, textList, type ActionState } from "@/lib/action-state"
import { businessToday } from "@/lib/format"
import { primaryLocation } from "@/lib/locations"
import { checkIn, createMembership } from "@/lib/service"
import type { MembershipDto, PaymentMethod } from "@/lib/service/HsService"

export interface SaleState extends ActionState {
  /** Added for this sale, so a second try after a refusal does not add them again. */
  added?: AddedPerson
  /** The pass is sold although a later step failed: selling again would charge twice. */
  sold?: { memberId: string; unfinished: Unfinished[] }
}

function revalidate() {
  for (const path of ["/today", "/reports", "/booking/checkins", "/community/memberships", "/community/passes", "/community/members", "/community/opportunities", "/billing/invoices", "/billing/charges", "/billing/payments"]) {
    revalidatePath(path)
  }
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
  for (const tag of ["stats:memberships", "stats:members", "stats:opportunities"]) revalidateTag(tag)
  // A pass sold is charged, billed and often paid at once.
  for (const tag of [STATS_CACHE_TAGS.payments, STATS_CACHE_TAGS.invoices, STATS_CACHE_TAGS.charges]) revalidateTag(tag)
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

  try {
    if (!planId) return { ...previous, success: false, error: "Choose a pass." }
    if (document === "ticket" && !method) return { ...previous, success: false, error: "Choose how it is paid." }
    if (person) {
      added = await addPerson(person, added)
      memberId = added.memberId
    }
    if (!memberId) return { ...previous, success: false, error: "Choose who buys it." }
    membership = (await createMembership({
      memberId,
      planId,
      startsAt: businessToday((await primaryLocation())?.timezone),
      extraIds: [],
      wonOpportunityIds: textList(formData, "wonOpportunityIds"),
    })) as MembershipDto
  } catch (error) {
    const unsure = "No clear answer came back, so the pass may or may not be sold. Look at the person’s page before you try again."
    return { ...problem(error, "The pass could not be sold."), ...(mayBeSaved(error) && { error: unsure }), added }
  }

  const unfinished = await billSale({ memberId, membershipId: membership.id, document, method, reference: text(formData, "reference") })
  if (formData.has("checkIn")) {
    await checkIn({ memberId, locationId: (await primaryLocation())?.id }).catch((error) =>
      unfinished.push(unfinishedBy("check-in", error))
    )
  }

  revalidate()
  return unfinished.length === 0 ? { success: true } : { success: false, sold: { memberId, unfinished } }
}
