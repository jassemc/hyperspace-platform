"use server"

import { escalateAuthError } from "@/lib/auth/api-auth"
import { revalidatePath, revalidateTag } from "next/cache"
import {
  getListMembers,
  updateMemberCompany,
} from "@/lib/service"
import type {
  MemberDto,
} from "@/lib/service/HsService"
import { type ActionState, problem, text } from "@/lib/action-state"
import {
  cancelMembershipAction as cancelMembership,
  renewMembershipAction as renewMembership,
  pauseMembershipAction as pauseMembership,
  resumeMembershipAction as resumeMembership,
} from "@/app/community/memberships/actions"


function revalidateCompany(companyId: string) {
  revalidatePath(`/community/companies/${companyId}`)
  revalidatePath("/community/companies")
  revalidatePath("/community/members")
  revalidateTag("stats:members")
  revalidateTag("stats:companies")
  revalidateTag("stats:memberships")
}

/**
 * Members without a company, or null when they could not be read. The API has
 * no filter for them, so the others are dropped from one page of results.
 */
export async function searchAttachableMembers(query: string): Promise<MemberDto[] | null> {
  try {
    const response = await getListMembers({ limit: 100, offset: 0, sort: "ASC", q: query.trim() || undefined })
    return ((response.results ?? []) as MemberDto[]).filter((member) => !member.companyId)
  } catch (error) {
    escalateAuthError(error)
    console.warn("Failed to search members without a company", error)
    return null
  }
}

export async function attachMemberAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const companyId = text(formData, "companyId")
    const memberId = text(formData, "memberId")

    if (!companyId) return { success: false, error: "The company is missing. Reload the page." }
    if (!memberId) return { success: false, error: "Choose a member." }

    await updateMemberCompany(memberId, { companyId })
    revalidateCompany(companyId)
    return { success: true }
  } catch (error) {
    return problem(error, "The member could not be added.")
  }
}

/**
 * Moves a member to another company via PUT /members/:id/company. That
 * endpoint accepts null to detach a member into a solo membership — and now
 * so does this action.
 */
export async function reassignMemberAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const memberId = text(formData, "memberId")
    const targetCompanyId = text(formData, "targetCompanyId")
    const currentCompanyId = text(formData, "currentCompanyId")
    const detach = formData.get("detach") === "on"

    if (!memberId) return { success: false, error: "The member is missing. Reload the page." }
    if (!detach && !targetCompanyId) {
      return { success: false, error: "Choose a company." }
    }
    if (targetCompanyId && targetCompanyId === currentCompanyId) {
      return { success: false, error: "They already belong to this company." }
    }

    await updateMemberCompany(memberId, { companyId: detach ? null : targetCompanyId ?? null })
    if (currentCompanyId) revalidateCompany(currentCompanyId)
    if (targetCompanyId) revalidateCompany(targetCompanyId)
    return { success: true }
  } catch (error) {
    return problem(error, "The member could not be moved.")
  }
}

/**
 * The memberships module owns the lifecycle; these only add the company page
 * to what gets revalidated, since the plans tab is what the user is looking at.
 */
async function onCompanyPage(
  run: (prev: ActionState, formData: FormData) => Promise<ActionState>,
  formData: FormData
): Promise<ActionState> {
  const result = await run({}, formData)
  const companyId = text(formData, "companyId")
  if (result.success && companyId) revalidateCompany(companyId)
  return result
}

export async function cancelCompanyMembershipAction(prev: ActionState, formData: FormData) { return onCompanyPage(cancelMembership, formData) }
export async function renewCompanyMembershipAction(prev: ActionState, formData: FormData) { return onCompanyPage(renewMembership, formData) }
export async function pauseCompanyMembershipAction(prev: ActionState, formData: FormData) { return onCompanyPage(pauseMembership, formData) }
export async function resumeCompanyMembershipAction(prev: ActionState, formData: FormData) { return onCompanyPage(resumeMembership, formData) }
