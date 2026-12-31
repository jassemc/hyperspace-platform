import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { createInvoice, createTicket, deleteDraftInvoice, issueInvoice, recordPayment, recordRefund, voidInvoice } from "@/lib/service"
import { revalidatePath, revalidateTag } from "next/cache"
import { createInvoiceAction, discardDraftAction, issueInvoiceAction, recordPaymentAction, recordRefundAction, voidInvoiceAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ deleteDraftInvoice: vi.fn(), issueInvoice: vi.fn(), createInvoice: vi.fn(), createTicket: vi.fn(), recordPayment: vi.fn(), recordRefund: vi.fn(), voidInvoice: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

const ACTIONS = [
  ["create", createInvoiceAction, form({ memberId: "m1", chargeIds: "c1" })],
  ["ticket", createInvoiceAction, form({ memberId: "m1", chargeIds: "c1", document: "ticket", method: "cash" })],
  ["pay", recordPaymentAction, form({ id: "i1", amount: "10", method: "cash" })],
  ["refund", recordRefundAction, form({ id: "i1", amount: "10", method: "cash" })],
  ["void", voidInvoiceAction, form({ id: "i1" })],
  ["issue", issueInvoiceAction, form({ id: "i1" })],
  ["discard", discardDraftAction, form({ id: "i1" })],
] as const

const failWith = (error: Error) => {
  for (const call of [createInvoice, createTicket, recordPayment, recordRefund, voidInvoice, issueInvoice, deleteDraftInvoice]) vi.mocked(call).mockRejectedValue(error)
}

describe("a refused invoice action", () => {
  beforeEach(() => vi.clearAllMocks())

  it.each(ACTIONS)("gives the reason of the API to %s", async (_, action, data) => {
    failWith(new HttpError("Invoice is void", 409, { type: "invoice_void", detail: "Invoice is void" }))
    expect(await action({}, data)).toMatchObject({ success: false, error: "Invoice is void", problemType: "invoice_void" })
  })

  it("says when the payment may be recorded all the same", async () => {
    failWith(new TypeError("fetch failed"))
    expect(await recordPaymentAction({}, form({ id: "i1", amount: "10", method: "cash" }))).toMatchObject({ error: "Failed to record payment", unsure: true })
  })
})

describe("recordRefundAction", () => {
  beforeEach(() => vi.clearAllMocks())

  it("sends the refund and says when the credit note is given back in full", async () => {
    vi.mocked(recordRefund).mockResolvedValue({ refund: {}, refunded: 47.6, settled: true } as never)
    const data = form({ id: "i1", amount: "27.6", method: "virement", reference: "TR-9", paidAt: "2026-12-28T23:00:00.000Z" })

    expect(await recordRefundAction({}, data)).toEqual({ success: true, settled: true })
    expect(recordRefund).toHaveBeenCalledWith("i1", { amount: 27.6, method: "virement", reference: "TR-9", paidAt: "2026-12-28T23:00:00.000Z" })
  })

  it.each([
    [{ id: "i1", amount: "0", method: "cash" }, "Type an amount above 0."],
    [{ id: "i1", amount: "10", method: "withholding" }, "Choose how the money was given back."],
  ])("refuses %j before anything is sent", async (fields, error) => {
    expect(await recordRefundAction({}, form(fields))).toEqual({ success: false, error })
    expect(recordRefund).not.toHaveBeenCalled()
  })

  it("passes the reason on by its code, and says when the refund may be recorded all the same", async () => {
    vi.mocked(recordRefund).mockRejectedValue(new HttpError("x", 409, { type: "refund_exceeds_balance", detail: "x" }))
    expect(await recordRefundAction({}, form({ id: "i1", amount: "10", method: "cash" }))).toMatchObject({ problemType: "refund_exceeds_balance", unsure: false })

    vi.mocked(recordRefund).mockRejectedValue(new TypeError("fetch failed"))
    expect(await recordRefundAction({}, form({ id: "i1", amount: "10", method: "cash" }))).toMatchObject({ error: "The refund could not be recorded.", unsure: true })
  })
})

describe("the money on Today", () => {
  beforeEach(() => vi.resetAllMocks())

  it.each(ACTIONS)("is read again after %s", async (name, action, data) => {
    vi.mocked(createInvoice).mockResolvedValue({ dueAt: "2027-01-05" } as never)
    vi.mocked(recordRefund).mockResolvedValue({ settled: true } as never)
    vi.mocked(issueInvoice).mockResolvedValue({ number: "1" } as never)

    expect(await action({}, data), name).toMatchObject({ success: true })
    expect(vi.mocked(revalidateTag).mock.calls).toEqual([["stats:payments"], ["stats:invoices"], ["stats:charges"]])
  })
})

describe("the money on Today, when no clear answer came back", () => {
  beforeEach(() => vi.resetAllMocks())

  const PAID = ACTIONS.filter(([name]) => name === "pay" || name === "refund" || name === "ticket")

  it.each(PAID)("is read again after %s, which may be saved", async (_, action, data) => {
    failWith(new TypeError("fetch failed"))

    expect(await action({}, data)).toMatchObject({ success: false, unsure: true })
    expect(vi.mocked(revalidateTag).mock.calls).toEqual([["stats:payments"], ["stats:invoices"], ["stats:charges"]])
  })

  it.each(PAID)("is kept after %s was refused", async (_, action, data) => {
    failWith(new HttpError("Invoice is void", 409, { type: "invoice_void", detail: "Invoice is void" }))

    expect(await action({}, data)).toMatchObject({ success: false, unsure: false })
    expect(revalidateTag).not.toHaveBeenCalled()
  })
})

describe("a draft invoice", () => {
  beforeEach(() => vi.clearAllMocks())

  it("is issued, and the number it got comes back", async () => {
    vi.mocked(issueInvoice).mockResolvedValue({ number: "HS-2026-0073" } as never)
    expect(await issueInvoiceAction({}, form({ id: "i1" }))).toEqual({ success: true, number: "HS-2026-0073" })
    expect(issueInvoice).toHaveBeenCalledWith("i1")
    expect(revalidatePath).toHaveBeenCalledWith("/billing/invoices/[id]", "page")
  })

  it("is discarded, and the lists of invoices and charges load again", async () => {
    vi.mocked(deleteDraftInvoice).mockResolvedValue(undefined as never)
    expect(await discardDraftAction({}, form({ id: "i1" }))).toEqual({ success: true })
    expect(deleteDraftInvoice).toHaveBeenCalledWith("i1")
    expect(revalidatePath).toHaveBeenCalledWith("/billing/invoices")
    expect(revalidatePath).toHaveBeenCalledWith("/billing/charges")
  })

  it("passes on by its code that the details of the business are missing", async () => {
    vi.mocked(issueInvoice).mockRejectedValue(new HttpError("x", 422, { type: "business_settings_incomplete", detail: "Fill in the business settings first: tax id" }))
    expect(await issueInvoiceAction({}, form({ id: "i1" }))).toMatchObject({ success: false, problemType: "business_settings_incomplete" })
  })

  it("is not sent without an id", async () => {
    expect(await issueInvoiceAction({}, form({}))).toMatchObject({ success: false })
    expect(await discardDraftAction({}, form({}))).toMatchObject({ success: false })
    expect(issueInvoice).not.toHaveBeenCalled()
    expect(deleteDraftInvoice).not.toHaveBeenCalled()
  })
})

describe("createInvoiceAction with a ticket", () => {
  beforeEach(() => vi.resetAllMocks())

  const ticket = (fields: Record<string, string>) => {
    const data = form({ document: "ticket", ...fields })
    data.append("chargeIds", "c1")
    data.append("chargeIds", "c2")
    return data
  }

  it("sends the ticked charges with how they are paid, and no date to pay by", async () => {
    vi.mocked(createTicket).mockResolvedValue({} as never)
    const data = ticket({ memberId: "m1", method: "check", reference: "R-1", dueAt: "2027-02-01" })
    expect(await createInvoiceAction({}, data)).toEqual({ success: true, ticket: true })
    expect(createTicket).toHaveBeenCalledExactlyOnceWith({ memberId: "m1", chargeIds: ["c1", "c2"], method: "check", reference: "R-1" })
    expect(createInvoice).not.toHaveBeenCalled()
  })

  it("bills a company too", async () => {
    vi.mocked(createTicket).mockResolvedValue({} as never)
    expect(await createInvoiceAction({}, ticket({ companyId: "co1", method: "cash" }))).toEqual({ success: true, ticket: true })
    expect(createTicket).toHaveBeenCalledExactlyOnceWith({ companyId: "co1", chargeIds: ["c1", "c2"], method: "cash" })
  })

  it.each([
    [{ memberId: "m1", companyId: "co1", method: "cash" }, "Choose a person or a company, not both"],
    [{ memberId: "m1" }, "Choose how it is paid."],
    [{ memberId: "m1", method: "withholding" }, "Choose how it is paid."],
  ])("refuses %j before anything is sent", async (fields, error) => {
    expect(await createInvoiceAction({}, ticket(fields as Record<string, string>))).toEqual({ success: false, error })
    expect(createTicket).not.toHaveBeenCalled()
  })

  it("asks to look first when no clear answer came back", async () => {
    vi.mocked(createTicket).mockRejectedValue(new TypeError("fetch failed"))
    expect(await createInvoiceAction({}, ticket({ memberId: "m1", method: "cash" }))).toMatchObject({
      success: false,
      error: "No clear answer came back, so the receipt may or may not be made. Look at the list of receipts before you try again.",
    })
  })

  it.each([{}, { document: "invoice" }, { document: "later" }])("makes an invoice without a payment for %j", async (fields) => {
    vi.mocked(createInvoice).mockResolvedValue({ dueAt: "2027-02-01" } as never)
    const data = form({ memberId: "m1", chargeIds: "c1", dueAt: "2027-02-01", ...(fields as Record<string, string>) })
    expect(await createInvoiceAction({}, data)).toEqual({ success: true, dueAt: "2027-02-01" })
    expect(createInvoice).toHaveBeenCalledExactlyOnceWith({ memberId: "m1", chargeIds: ["c1"], dueAt: "2027-02-01" })
    expect(createTicket).not.toHaveBeenCalled()
    expect(recordPayment).not.toHaveBeenCalled()
  })
})

describe("a receipt from the form", () => {
  it("sends the total that was on the screen, so another one is refused", async () => {
    vi.mocked(createTicket).mockResolvedValue({} as never)
    await createInvoiceAction({}, form({ memberId: "m1", chargeIds: "c1", document: "ticket", method: "cash", expectedTotalTtc: "-47.6" }))
    expect(createTicket).toHaveBeenLastCalledWith(expect.objectContaining({ expectedTotalTtc: -47.6 }))
  })
})
