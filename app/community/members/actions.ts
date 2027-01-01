"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import {
  createMember,
  updateMember,
  updateMemberStatus,
  updateMemberCompany,
} from "@/lib/service"
import type {
  CreateMemberDto,
  MemberSegment,
  MemberStatusUpdate,
  UpdateMemberDto,
} from "@/lib/service/HsService"
import { type ActionState, FormError, problem, text, clearableText, tags, textOrNull } from "@/lib/action-state"
import { parseAddress } from "@/lib/address"
import { memberGap } from "./member-gap"
import { MEMBER_ROUTE_PATTERN } from "./[id]/member-route"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"


function revalidate() {
  revalidatePath("/community/members")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
  // A member's employer change moves company figures too.
  revalidateTag("stats:members")
  revalidateTag("stats:companies")
}

/**
 * Fields common to create and update. `companyId` is deliberately absent —
 * employment moves through PUT /members/:id/company, not the member patch.
 */
function parseMemberPayload(formData: FormData): UpdateMemberDto {
  const fullName = text(formData, "fullName")
  if (!fullName) {
    throw new FormError("Full name is required")
  }

  return {
    fullName,
    email: text(formData, "email"),
    phone: clearableText(formData, "phone"),
    billingName: textOrNull(formData, "billingName"),
    taxId: textOrNull(formData, "taxId"),
    billingAddress: parseAddress(formData) ?? null,
    notes: clearableText(formData, "notes"),
    segment: (text(formData, "segment") as MemberSegment) || undefined,
    // Both roles are company-scoped and rejected without an employer.
    isBillingPerson: formData.get("isBillingPerson") === "on",
    isContactPerson: formData.get("isContactPerson") === "on",
    tags: tags(formData),
  }
}

/** Both roles are company-scoped; the API refuses them without an employer. */
function roleWithoutCompany(payload: UpdateMemberDto, companyId: string | undefined): ActionState | null {
  if ((payload.isBillingPerson || payload.isContactPerson) && !companyId) {
    return { success: false, error: "Billing and contact roles need an employer. Pick a company first." }
  }
  return null
}

export async function createMemberAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const companyId = text(formData, "companyId")
    const payload = parseMemberPayload(formData)

    const gap = memberGap({ fullName: payload.fullName ?? "", phone: payload.phone ?? "", email: payload.email ?? "" }, true)
    if (gap) return { success: false, error: gap }

    const roleError = roleWithoutCompany(payload, companyId)
    if (roleError) return roleError

    const data: CreateMemberDto = {
      ...payload,
      fullName: payload.fullName as string,
      companyId,
    }

    await createMember(data)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The person could not be added.")
  }
}

/**
 * Employment is a separate endpoint, and a move clears both roles, so they are
 * given last. The details go first: when they are refused, nobody has moved.
 */
async function updateAndMove(
  id: string,
  { isBillingPerson, isContactPerson, ...details }: UpdateMemberDto,
  companyId: string | undefined,
) {
  await updateMember(id, details)
  try {
    await updateMemberCompany(id, { companyId: companyId ?? null })
    if (isBillingPerson || isContactPerson) {
      await updateMember(id, { isBillingPerson, isContactPerson })
    }
  } catch (error) {
    // The details are saved already, so the pages must show them.
    revalidate()
    throw error
  }
}

export async function updateMemberAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = formData.get("id") as string
    if (!id) {
      return { success: false, error: "The person is missing. Reload the page." }
    }

    const data = {
      ...parseMemberPayload(formData),
      email: textOrNull(formData, "email"),
      segment: textOrNull(formData, "segment"),
      tags: tags(formData) ?? [],
    } as UpdateMemberDto
    const companyId = text(formData, "companyId")

    const roleError = roleWithoutCompany(data, companyId)
    if (roleError) return roleError

    if (companyId === text(formData, "previousCompanyId")) {
      await updateMember(id, data)
    } else {
      await updateAndMove(id, data, companyId)
    }

    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The person could not be saved.")
  }
}

/**
 * Pins or clears the lifecycle status. Replaces the removed portal invite and
 * unlink actions, which the API no longer exposes.
 */
export async function updateMemberStatusAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = formData.get("id") as string
    if (!id) {
      return { success: false, error: "The person is missing. Reload the page." }
    }

    const status = text(formData, "status") as MemberStatusUpdate | undefined
    if (!status) {
      return { success: false, error: "Status is required" }
    }

    await updateMemberStatus(id, { status })
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to update status")
  }
}
