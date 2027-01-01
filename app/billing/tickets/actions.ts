"use server"

import type { PaymentState } from "@/app/billing/invoices/actions"
import { unsureAfter } from "@/app/billing/refresh"
import { refreshPages } from "@/lib/refresh-pages"
import { DESK_METHODS } from "@/components/form/document"
import { problem, text } from "@/lib/action-state"
import { asEnum } from "@/lib/search-params"
import { invoiceToTicket, refundTicket, ticketToInvoice } from "@/lib/service"
import type { InvoiceDto } from "@/lib/service/HsService"

/** `document` is the new one: the refund ticket, or what the old one was switched to. */
export type DocumentState = PaymentState & { document?: Pick<InvoiceDto, "id" | "number"> }

const RELOAD = "This could not be saved. Reload and try again."

const deskMethod = (formData: FormData) => asEnum(text(formData, "method"), DESK_METHODS.map(({ value }) => value))

async function answer(save: Promise<InvoiceDto>, fallback: string): Promise<DocumentState> {
  try {
    const { id, number } = await save
    refreshPages("opportunities")
    return { success: true, document: { id, number } }
  } catch (error) {
    return { ...problem(error, fallback), unsure: unsureAfter(error) }
  }
}

export async function refundTicketAction(prevState: DocumentState, formData: FormData): Promise<DocumentState> {
  const id = text(formData, "id")
  const method = deskMethod(formData)
  if (!id) return { success: false, error: RELOAD }
  if (!method) return { success: false, error: "Choose how the money is given back." }
  return answer(refundTicket(id, { method, reference: text(formData, "reference") }), "The receipt could not be refunded.")
}

/** `method` pays the timbre, and is left out when there is none. */
export async function ticketToInvoiceAction(prevState: DocumentState, formData: FormData): Promise<DocumentState> {
  const id = text(formData, "id")
  const stampMethod = deskMethod(formData)
  if (!id) return { success: false, error: RELOAD }
  if (!stampMethod && text(formData, "method")) return { success: false, error: "Choose how the timbre is paid." }
  return answer(
    ticketToInvoice(id, { stampMethod, stampReference: text(formData, "reference") }),
    "The receipt could not be switched to an invoice.",
  )
}

export async function invoiceToTicketAction(prevState: DocumentState, formData: FormData): Promise<DocumentState> {
  const id = text(formData, "id")
  const method = deskMethod(formData)
  if (!id) return { success: false, error: RELOAD }
  if (!method) return { success: false, error: "Choose how it is paid." }
  return answer(invoiceToTicket(id, { method, reference: text(formData, "reference") }), "The invoice could not be switched to a receipt.")
}
