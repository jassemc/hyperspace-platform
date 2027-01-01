"use server"

import { unsureAfter } from "@/app/billing/refresh"
import { refreshPages } from "@/lib/refresh-pages"
import { type ActionState, num, problem, text } from "@/lib/action-state"
import { createInvoice, createTicket, deleteDraftInvoice, issueInvoice, quoteDocument, recordPayment, recordRefund, voidInvoice } from "@/lib/service"
import { asEnum } from "@/lib/search-params"
import type { CreateInvoiceDto, CreatePaymentDto, CreateRefundDto, CreateTicketDto, DocumentQuoteDto, PaymentMethod, QuoteDocumentDto } from "@/lib/service/HsService"
import { REFUND_METHODS } from "./payment-methods"

export type PaymentState = ActionState & {
  /** The payment may have been recorded all the same. */
  unsure?: boolean
}

/** `dueAt` is the date an invoice got, which the form may not have known. `ticket` says it is a ticket instead. */
export type CreatedState = PaymentState & { dueAt?: string; ticket?: boolean }

/** A ticket is paid as it is made, so without a clear answer staff have to look before they take money again. */
async function createPaidTicket(payer: Pick<CreateTicketDto, "memberId" | "companyId">, chargeIds: string[], formData: FormData): Promise<CreatedState> {
  const method = asEnum(text(formData, "method"), REFUND_METHODS.map(({ value }) => value))
  if (!method) return { success: false, error: "Choose how it is paid." }

  try {
    await createTicket({ ...payer, chargeIds, method, reference: text(formData, "reference"), expectedTotalTtc: num(formData, "expectedTotalTtc") })
    refreshPages()
    return { success: true, ticket: true }
  } catch (error) {
    const unsure = unsureAfter(error)
    return {
      ...problem(error, "The receipt could not be created."),
      ...(unsure && { error: "No clear answer came back, so the receipt may or may not be made. Look at the list of receipts before you try again." }),
      unsure,
    }
  }
}

/** What the ticked charges would come to. The reason comes back as a value, since a thrown one loses its message. */
export async function quoteDocumentAction(input: QuoteDocumentDto): Promise<{ quote?: DocumentQuoteDto; error?: string }> {
  try {
    return { quote: (await quoteDocument(input)) as DocumentQuoteDto }
  } catch (error) {
    return { error: problem(error, "The price could not be worked out.").error }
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
      return { success: false, error: "Choose a person or a company, not both" }
    }

    const chargeIds = formData.getAll("chargeIds").map(String).filter(Boolean)
    if (chargeIds.length === 0) {
      return { success: false, error: "Select at least one charge to invoice" }
    }

    if (text(formData, "document") === "ticket") return await createPaidTicket({ memberId, companyId }, chargeIds, formData)

    const data: CreateInvoiceDto = {
      memberId,
      companyId,
      chargeIds,
      dueAt: text(formData, "dueAt"),
    }

    const { dueAt } = await createInvoice(data)
    refreshPages()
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
    refreshPages()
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
    refreshPages()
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
    refreshPages()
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
    refreshPages()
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
    refreshPages()
    return { success: true }
  } catch (error) {
    return problem(error, "Failed to void invoice")
  }
}
