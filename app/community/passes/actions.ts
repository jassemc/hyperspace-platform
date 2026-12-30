"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { postedPerson } from "@/components/form/new-person"
import { problem, text, textList, type ActionState } from "@/lib/action-state"
import { businessToday } from "@/lib/format"
import { primaryLocation } from "@/lib/locations"
import { checkIn, createInvoice, createMember, createMembership, getListCharges, recordPayment } from "@/lib/service"
import type { ChargeDto, MemberDto, MembershipDto, PaymentMethod } from "@/lib/service/HsService"
import type { Unfinished } from "./pass-sale"

export interface SaleState extends ActionState {
  /** Added for this sale, so a second try after a refusal does not add them again. */
  added?: { memberId: string; typed: string }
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
  // A pass sold is charged, invoiced and often paid at once.
  for (const tag of [STATS_CACHE_TAGS.payments, STATS_CACHE_TAGS.invoices, STATS_CACHE_TAGS.charges]) revalidateTag(tag)
}

const reason = (error: unknown) =>
  mayBeSaved(error) ? "No clear answer came back, so look before you do it by hand." : (problem(error, "Do it by hand.").error ?? "")

/** The charges this sale made. */
async function chargesOf(membershipId: string): Promise<string[]> {
  const page = await getListCharges({ limit: 100, offset: 0, sort: "DESC", uninvoiced: true, membershipId })
  return ((page.results ?? []) as ChargeDto[]).map(({ id }) => id)
}

/**
 * Sells a pass that starts today, invoices it, takes the money and checks the
 * person in. The API has no single call for it: once the pass is sold, a step
 * that fails is reported and the ones that do not need it go on.
 */
export async function sellPassAction(previous: SaleState, formData: FormData): Promise<SaleState> {
  const planId = text(formData, "planId")
  const person = postedPerson(formData)
  const typed = JSON.stringify(person)
  let added = previous.added
  let memberId = text(formData, "memberId")
  let membership: MembershipDto

  try {
    if (!planId) return { ...previous, success: false, error: "Choose a pass." }
    if (person) {
      if (added?.typed !== typed) {
        added = { memberId: ((await createMember(person)) as MemberDto).id, typed }
      }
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

  const unfinished: Unfinished[] = []
  const method = text(formData, "method") as PaymentMethod | undefined
  try {
    const chargeIds = await chargesOf(membership.id)
    if (chargeIds.length > 0) {
      const invoice = await createInvoice({ memberId, chargeIds })
      if (method) {
        await recordPayment(invoice.id, { amount: invoice.totalTtc, method, reference: text(formData, "reference") }).catch((error) =>
          unfinished.push({ step: "payment", reason: reason(error) })
        )
      }
    }
  } catch (error) {
    unfinished.push({ step: "invoice", reason: reason(error) })
  }
  if (formData.has("checkIn")) {
    await checkIn({ memberId, locationId: (await primaryLocation())?.id }).catch((error) =>
      unfinished.push({ step: "check-in", reason: reason(error) })
    )
  }

  revalidate()
  return unfinished.length === 0 ? { success: true } : { success: false, sold: { memberId, unfinished } }
}
