"use server"

import { revalidatePath } from "next/cache"
import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { type ActionState, FormError, num, problem, text, textOrNull } from "@/lib/action-state"
import { cancelVoucher, createVouchers } from "@/lib/service"
import type { CreateVouchersDto, VoucherDto } from "@/lib/service/HsService"

export type NewVouchersState = ActionState & { codes?: string[] }

const PROBLEMS: Record<string, string> = {
  discount_not_eligible: "This discount cannot be given any more. Choose another one.",
  discount_not_found: "This discount no longer exists. Choose another one.",
  member_not_found: "This person no longer exists. Choose someone else.",
  voucher_last_day_past: "The last day is before today.",
  voucher_used: "This voucher was used, so it cannot be cancelled.",
  voucher_cancelled: "This voucher is cancelled already.",
  voucher_not_found: "This voucher no longer exists.",
}

function refreshVouchers() {
  revalidatePath("/billing/discounts")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
}

/** `unclear` is said when it may be saved all the same. It sends staff to the list, so that is read again. */
function refused(error: unknown, fallback: string, unclear: string): ActionState {
  const state = problem(error, fallback)
  if (mayBeSaved(error)) {
    refreshVouchers()
    return { ...state, error: unclear, unsure: true }
  }
  return { ...state, error: PROBLEMS[state.problemType ?? ""] ?? state.error }
}

/** A record only: whoever has the code can use it. */
function holder(formData: FormData): Pick<CreateVouchersDto, "memberId" | "holderName"> {
  const givenTo = text(formData, "givenTo")
  if (givenTo === "person") {
    const memberId = text(formData, "memberId")
    if (!memberId) throw new FormError("Choose the person it is given to.")
    return { memberId }
  }
  if (givenTo === "other") {
    const holderName = text(formData, "holderName")
    if (!holderName) throw new FormError("Write who it is given to.")
    return { holderName }
  }
  return {}
}

function newVouchers(formData: FormData): CreateVouchersDto {
  const discountId = text(formData, "discountId")
  const count = num(formData, "count")
  if (!discountId) throw new FormError("Choose a discount.")
  if (!count || !Number.isInteger(count) || count < 1 || count > 100) throw new FormError("Enter a whole number of vouchers, from 1 to 100.")
  return {
    discountId,
    count,
    ...holder(formData),
    // The API takes a missing day for the usual last day, and null for none.
    validUntil: textOrNull(formData, "validUntil"),
    note: text(formData, "note"),
  }
}

export async function createVouchersAction(prevState: NewVouchersState, formData: FormData): Promise<NewVouchersState> {
  try {
    const made = (await createVouchers(newVouchers(formData))) as VoucherDto[]
    refreshVouchers()
    return { success: true, codes: made.map(({ code }) => code) }
  } catch (error) {
    return refused(
      error,
      "The vouchers could not be made.",
      "No clear answer came back, so the vouchers may or may not be made. Look at the list before you try again."
    )
  }
}

export async function cancelVoucherAction(id: string): Promise<ActionState> {
  try {
    await cancelVoucher(id)
    refreshVouchers()
    return { success: true }
  } catch (error) {
    return refused(error, "The voucher could not be cancelled.", "No clear answer came back. Look at the list before you try again.")
  }
}
