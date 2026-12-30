"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { num, problem, text, type ActionState } from "@/lib/action-state"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import { createCharge } from "@/lib/service"
import type { CreateChargeDto } from "@/lib/service/HsService"
import { CREATABLE_CHARGE_KINDS, type CreatableChargeKind } from "./charge-meta"

export async function createChargeAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const kind = text(formData, "kind") as CreatableChargeKind | undefined
    const memberId = text(formData, "memberId")
    const companyId = text(formData, "companyId")

    if (!kind || !CREATABLE_CHARGE_KINDS.includes(kind)) {
      return { success: false, error: "Select a charge kind that can be raised manually" }
    }
    if (!memberId && !companyId) return { success: false, error: "Choose a person or a company" }
    if (memberId && companyId) {
      return { success: false, error: "A charge belongs to a person or a company, not both" }
    }

    const data: CreateChargeDto = {
      kind,
      memberId,
      companyId,
      planId: text(formData, "planId"),
      description: text(formData, "description"),
      amountHt: num(formData, "amountHt"),
      vatRate: num(formData, "vatRate"),
      accountingCode: text(formData, "accountingCode"),
    }

    await createCharge(data)
    revalidatePath("/billing/charges")
    revalidatePath("/billing/invoices")
    revalidatePath(MEMBER_ROUTE_PATTERN, "page")
    revalidatePath(COMPANY_ROUTE_PATTERN, "page")
    // Member and company status consider charges.
    revalidateTag("stats:members")
    revalidateTag("stats:companies")
    revalidateTag(STATS_CACHE_TAGS.charges)
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to create charge")
  }
}
