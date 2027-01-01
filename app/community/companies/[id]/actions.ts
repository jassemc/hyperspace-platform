"use server"

import { escalateAuthError } from "@/lib/auth/api-auth"
import {
  getListMembers,
  updateMemberCompany,
} from "@/lib/service"
import type {
  MemberDto,
} from "@/lib/service/HsService"
import { type ActionState, problem, text } from "@/lib/action-state"
import { refreshPages } from "@/lib/refresh-pages"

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
    if (!memberId) return { success: false, error: "Choose a person." }

    await updateMemberCompany(memberId, { companyId })
    refreshPages()
    return { success: true }
  } catch (error) {
    return problem(error, "The person could not be added.")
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

    if (!memberId) return { success: false, error: "The person is missing. Reload the page." }
    if (!detach && !targetCompanyId) {
      return { success: false, error: "Choose a company." }
    }
    if (targetCompanyId && targetCompanyId === currentCompanyId) {
      return { success: false, error: "They already belong to this company." }
    }

    await updateMemberCompany(memberId, { companyId: detach ? null : targetCompanyId ?? null })
    refreshPages()
    return { success: true }
  } catch (error) {
    return problem(error, "The person could not be moved.")
  }
}
