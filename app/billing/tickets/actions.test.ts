import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { revalidatePath, revalidateTag } from "next/cache"
import { invoiceToTicket, refundTicket, ticketToInvoice } from "@/lib/service"
import { invoiceToTicketAction, refundTicketAction, ticketToInvoiceAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ invoiceToTicket: vi.fn(), refundTicket: vi.fn(), ticketToInvoice: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

const ACTIONS = [
  ["refund", refundTicketAction, refundTicket, { method: "card", reference: "R-1" }],
  ["to-invoice", ticketToInvoiceAction, ticketToInvoice, { stampMethod: "card", stampReference: "R-1" }],
  ["to-ticket", invoiceToTicketAction, invoiceToTicket, { method: "card", reference: "R-1" }],
] as const

beforeEach(() => vi.resetAllMocks())

describe.each(ACTIONS)("%s", (_, action, call, body) => {
  const sent = form({ id: "d-1", method: "card", reference: "R-1" })

  it("sends how it is paid and answers with the new document", async () => {
    vi.mocked(call).mockResolvedValue({ id: "d-2", number: "T-2027-0002", totalTtc: 119 } as never)
    expect(await action({}, sent)).toEqual({ success: true, document: { id: "d-2", number: "T-2027-0002" } })
    expect(call).toHaveBeenCalledExactlyOnceWith("d-1", body)
  })

  it("refreshes the documents, the money, and what was sold", async () => {
    vi.mocked(call).mockResolvedValue({ id: "d-2", number: "T-2027-0002" } as never)
    await action({}, sent)
    for (const path of ["/today", "/reports", "/billing/tickets", "/billing/invoices", "/billing/payments", "/billing/charges", "/community/passes", "/community/memberships"]) {
      expect(revalidatePath).toHaveBeenCalledWith(path)
    }
    expect(revalidatePath).toHaveBeenCalledWith("/billing/invoices/[id]", "page")
    for (const tag of ["stats:payments", "stats:invoices", "stats:charges", "stats:memberships"]) expect(revalidateTag).toHaveBeenCalledWith(tag)
  })

  it("passes on a refusal, which is certain", async () => {
    vi.mocked(call).mockRejectedValue(new HttpError("x", 409, { type: "document_replaced", detail: "Replaced" }))
    expect(await action({}, sent)).toMatchObject({ success: false, problemType: "document_replaced", unsure: false })
  })

  it.each([new TypeError("fetch failed"), new HttpError("x", 502, {})])("says it may be done all the same after %s", async (error) => {
    vi.mocked(call).mockRejectedValue(error)
    expect(await action({}, sent)).toMatchObject({ success: false, unsure: true })
    expect(revalidateTag).toHaveBeenCalledWith("stats:payments")
  })

  it("never takes tax withheld, and needs a document", async () => {
    expect(await action({}, form({ id: "d-1", method: "withholding" }))).toMatchObject({ success: false })
    expect(await action({}, form({ method: "cash" }))).toMatchObject({ success: false })
    expect(call).not.toHaveBeenCalled()
  })
})

describe("without a way of paying", () => {
  it("still switches to an invoice, as there may be no timbre", async () => {
    vi.mocked(ticketToInvoice).mockResolvedValue({ id: "d-2", number: "HS-2027-0042" } as never)
    expect(await ticketToInvoiceAction({}, form({ id: "d-1" }))).toMatchObject({ success: true })
    expect(ticketToInvoice).toHaveBeenCalledExactlyOnceWith("d-1", {})
  })

  it("neither refunds nor makes a ticket", async () => {
    expect(await refundTicketAction({}, form({ id: "d-1" }))).toEqual({ success: false, error: "Choose how the money is given back." })
    expect(await invoiceToTicketAction({}, form({ id: "d-1" }))).toEqual({ success: false, error: "Choose how it is paid." })
  })
})
