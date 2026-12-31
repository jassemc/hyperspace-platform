"use server"

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import { MEMBER_ROUTE_PATTERN } from "@/app/community/members/[id]/member-route"
import { COMPANY_ROUTE_PATTERN } from "@/app/community/companies/[id]/company-route"
import { type ActionState, num, problem, text } from "@/lib/action-state"
import { createInvoice, createTicket, deleteDraftInvoice, issueInvoice, recordPayment, recordRefund, voidInvoice } from "@/lib/service"
import { mayBeSaved } from "./payment-problem"
import { asEnum } from "@/lib/search-params"
import type { CreateInvoiceDto, CreatePaymentDto, CreateRefundDto, PaymentMethod } from "@/lib/service/HsService"
import { REFUND_METHODS } from "./payment-methods"

export type PaymentState = ActionState & {
  /** The payment may have been recorded all the same. */
  unsure?: boolean
}

function revalidate() {
  revalidatePath("/today")
  revalidatePath("/reports")
  revalidatePath("/billing/invoices")
  revalidatePath("/billing/invoices/[id]", "page")
  revalidatePath("/billing/payments")
  revalidatePath("/billing/charges")
  // Whether a pass is paid, and the deposit a membership holds, follow the invoice.
  revalidatePath("/community/passes")
  revalidatePath("/community/memberships/[id]", "page")
  revalidatePath(MEMBER_ROUTE_PATTERN, "page")
  revalidatePath(COMPANY_ROUTE_PATTERN, "page")
  revalidateMoney()
}

/** The money on Today. */
function revalidateMoney() {
  revalidateTag(STATS_CACHE_TAGS.payments)
  revalidateTag(STATS_CACHE_TAGS.invoices)
  revalidateTag(STATS_CACHE_TAGS.charges)
}

/** Whether it may be saved all the same: then the money on Today may have changed too. */
function unsureAfter(error: unknown): boolean {
  const unsure = mayBeSaved(error)
  if (unsure) revalidateMoney()
  return unsure
}

/** `dueAt` is the date an invoice got, which the form may not have known. `ticket` says it is a ticket instead. */
export type CreatedState = PaymentState & { dueAt?: string; ticket?: boolean }

/** A ticket is paid as it is made, so without a clear answer staff have to look before they take money again. */
async function createPaidTicket(memberId: string | undefined, chargeIds: string[], formData: FormData): Promise<CreatedState> {
  const method = asEnum(text(formData, "method"), REFUND_METHODS.map(({ value }) => value))
  if (!memberId) return { success: false, error: "A ticket is for a person. Choose an invoice." }
  if (!method) return { success: false, error: "Choose how it is paid." }

  try {
    await createTicket({ memberId, chargeIds, method, reference: text(formData, "reference") })
    revalidate()
    return { success: true, ticket: true }
  } catch (error) {
    const unsure = unsureAfter(error)
    return {
      ...problem(error, "The ticket could not be created."),
      ...(unsure && { error: "No clear answer came back, so the ticket may or may not be made. Look at the list of invoices before you try again." }),
      unsure,
    }
  }
}

export async function createInvoiceAction(
  prevState: ActionState,
  formData: FormData
): Promise<CreatedState> {
  try {
    const memberId = text(formData, "memberId")
    const companyId = text(formData, "companyId")

    if (!memberId && !companyId) return { success: false, error: "Choose a person or a company" }
    if (memberId && companyId) {
      return { success: false, error: "An invoice is billed to a person or a company, not both" }
    }

    const chargeIds = formData.getAll("chargeIds").map(String).filter(Boolean)
    if (chargeIds.length === 0) {
      return { success: false, error: "Select at least one charge to invoice" }
    }

    if (text(formData, "document") === "ticket") return await createPaidTicket(memberId, chargeIds, formData)

    const data: CreateInvoiceDto = {
      memberId,
      companyId,
      chargeIds,
      dueAt: text(formData, "dueAt"),
    }

    const { dueAt } = await createInvoice(data)
    revalidate()
    return { success: true, dueAt }
  } catch (error) {
    return problem(error, "Failed to create invoice")
  }
}

export async function recordPaymentAction(
  prevState: PaymentState,
  formData: FormData
): Promise<PaymentState> {
  try {
    const id = text(formData, "id")
    const amount = num(formData, "amount")
    const method = text(formData, "method") as PaymentMethod | undefined

    if (!id) return { success: false, error: "Invoice ID is required" }
    if (amount === undefined || amount <= 0) {
      return { success: false, error: "Enter an amount greater than 0" }
    }
    if (!method) return { success: false, error: "Select a payment method" }

    const data: CreatePaymentDto = {
      amount,
      method,
      reference: text(formData, "reference"),
      paidAt: text(formData, "paidAt"),
    }

    await recordPayment(id, data)
    revalidate()
    return { success: true }
  } catch (error) {
    return { ...problem(error, "Failed to record payment"), unsure: unsureAfter(error) }
  }
}

/** `settled` says the credit note is now given back in full. */
export type RefundState = PaymentState & { settled?: boolean }

export async function recordRefundAction(prevState: RefundState, formData: FormData): Promise<RefundState> {
  try {
    const id = text(formData, "id")
    const amount = num(formData, "amount")
    const method = asEnum(text(formData, "method"), REFUND_METHODS.map(({ value }) => value))

    if (!id) return { success: false, error: "The refund could not be recorded. Reload and try again." }
    if (amount === undefined || amount <= 0) return { success: false, error: "Type an amount above 0." }
    if (!method) return { success: false, error: "Choose how the money was given back." }

    const data: CreateRefundDto = {
      amount,
      method,
      reference: text(formData, "reference"),
      paidAt: text(formData, "paidAt"),
    }

    const { settled } = await recordRefund(id, data)
    revalidate()
    return { success: true, settled }
  } catch (error) {
    return { ...problem(error, "The refund could not be recorded."), unsure: unsureAfter(error) }
  }
}

/** `number` is the one the invoice got. */
export type IssuedState = ActionState & { number?: string | null }

export async function issueInvoiceAction(prevState: IssuedState, formData: FormData): Promise<IssuedState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The draft could not be issued. Reload and try again." }

    const { number } = await issueInvoice(id)
    revalidate()
    return { success: true, number }
  } catch (error) {
    return problem(error, "The draft could not be issued.")
  }
}

export async function discardDraftAction(prevState: ActionState, formData: FormData): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "The draft could not be discarded. Reload and try again." }

    await deleteDraftInvoice(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "The draft could not be discarded.")
  }
}

export async function voidInvoiceAction(
  prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  try {
    const id = text(formData, "id")
    if (!id) return { success: false, error: "Invoice ID is required" }

    await voidInvoice(id)
    revalidate()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to void invoice")
  }
}
