import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { createInvoice, createTicket, getListCharges, recordPayment } from "@/lib/service"
import { billSale } from "./bill-sale"

vi.mock("@/lib/service", () => ({ createInvoice: vi.fn(), createTicket: vi.fn(), getListCharges: vi.fn(), recordPayment: vi.fn() }))

const UNCLEAR = "No clear answer came back, so look before you do it by hand."
const SALE = { memberId: "m-1", membershipId: "ms-1" }
const refusal = (detail: string) => new HttpError("No", 422, { type: "refused", detail })

describe("billSale", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(getListCharges).mockResolvedValue({ results: [{ id: "c-1", amountHt: 100, vat: 19 }, { id: "c-2", amountHt: 1, vat: 0 }] } as never)
    vi.mocked(createInvoice).mockResolvedValue({ id: "i-1", totalTtc: 120 } as never)
    vi.mocked(recordPayment).mockResolvedValue({} as never)
  })

  const nothingBilled = () => {
    expect(createInvoice).not.toHaveBeenCalled()
    expect(createTicket).not.toHaveBeenCalled()
    expect(recordPayment).not.toHaveBeenCalled()
  }

  it("does nothing when the billing is for later", async () => {
    expect(await billSale({ ...SALE, document: "later", method: "cash" })).toEqual([])
    expect(getListCharges).not.toHaveBeenCalled()
    nothingBilled()
  })

  it.each(["invoice", "ticket"] as const)("makes no %s when the sale has no charges", async (document) => {
    vi.mocked(getListCharges).mockResolvedValue({ results: [] } as never)
    expect(await billSale({ ...SALE, document, method: "cash" })).toEqual([])
    nothingBilled()
  })

  it.each(["invoice", "ticket"] as const)("makes no %s when the charges add up to nothing", async (document) => {
    vi.mocked(getListCharges).mockResolvedValue({ results: [{ id: "c-1", amountHt: 14.3, vat: 2.717 }, { id: "c-2", amountHt: -14.3, vat: -2.717 }] } as never)
    expect(await billSale({ ...SALE, document, method: "cash" })).toEqual([])
    nothingBilled()
  })

  it.each(["invoice", "ticket"] as const)("makes no %s when only the rounding of the VAT is left", async (document) => {
    const charges = [{ id: "c-1", amountHt: 8.403, vat: 1.597 }, { id: "c-2", amountHt: -1.681, vat: -0.319 }, { id: "c-3", amountHt: -6.722, vat: -1.277 }]
    vi.mocked(getListCharges).mockResolvedValue({ results: charges } as never)
    expect(await billSale({ ...SALE, document, method: "cash" })).toEqual([])
    nothingBilled()
  })

  describe("with a ticket", () => {
    it("makes the ticket and its payment in one call", async () => {
      expect(await billSale({ ...SALE, document: "ticket", method: "card", reference: "R-1" })).toEqual([])
      expect(getListCharges).toHaveBeenCalledWith(expect.objectContaining({ membershipId: "ms-1", uninvoiced: true }))
      expect(createTicket).toHaveBeenCalledExactlyOnceWith({ memberId: "m-1", chargeIds: ["c-1", "c-2"], method: "card", reference: "R-1" })
      expect(createInvoice).not.toHaveBeenCalled()
      expect(recordPayment).not.toHaveBeenCalled()
    })

    it("makes one for a company too", async () => {
      expect(await billSale({ companyId: "co-1", membershipId: "ms-1", document: "ticket", method: "cash" })).toEqual([])
      expect(createTicket).toHaveBeenCalledExactlyOnceWith({ companyId: "co-1", chargeIds: ["c-1", "c-2"], method: "cash" })
      expect(createInvoice).not.toHaveBeenCalled()
    })

    it("asks to look first when no clear answer came back", async () => {
      vi.mocked(createTicket).mockRejectedValue(new Error("timeout"))
      expect(await billSale({ ...SALE, document: "ticket", method: "cash" })).toEqual([{ step: "ticket", reason: UNCLEAR }])
      expect(createTicket).toHaveBeenCalledTimes(1)
    })

    it("gives the reason of a refusal", async () => {
      vi.mocked(createTicket).mockRejectedValue(refusal("Already billed."))
      expect(await billSale({ ...SALE, document: "ticket", method: "cash" })).toEqual([{ step: "ticket", reason: "Already billed." }])
    })

    it("reports the ticket when the charges could not be read", async () => {
      vi.mocked(getListCharges).mockRejectedValue(new Error("timeout"))
      expect(await billSale({ ...SALE, document: "ticket", method: "cash" })).toEqual([{ step: "ticket", reason: UNCLEAR }])
      nothingBilled()
    })

    it.each([
      ["nobody said how it was paid", { ...SALE }],
      ["tax was withheld", { ...SALE, method: "withholding" as const }],
    ])("is not sent when %s", async (_, sale) => {
      expect(await billSale({ ...sale, document: "ticket" })).toMatchObject([{ step: "ticket" }])
      nothingBilled()
    })
  })

  describe("with an invoice", () => {
    it("invoices the charges and records the whole amount", async () => {
      expect(await billSale({ ...SALE, document: "invoice", method: "virement", reference: "V-1" })).toEqual([])
      expect(createInvoice).toHaveBeenCalledExactlyOnceWith({ memberId: "m-1", chargeIds: ["c-1", "c-2"] })
      expect(recordPayment).toHaveBeenCalledExactlyOnceWith("i-1", { amount: 120, method: "virement", reference: "V-1" })
      expect(createTicket).not.toHaveBeenCalled()
    })

    it("stays open when it is not paid yet", async () => {
      expect(await billSale({ companyId: "co-1", membershipId: "ms-1", document: "invoice" })).toEqual([])
      expect(createInvoice).toHaveBeenCalledWith({ companyId: "co-1", chargeIds: ["c-1", "c-2"] })
      expect(recordPayment).not.toHaveBeenCalled()
    })

    it("records no payment on an invoice that comes to zero", async () => {
      vi.mocked(createInvoice).mockResolvedValue({ id: "i-1", totalTtc: 0 } as never)
      expect(await billSale({ ...SALE, document: "invoice", method: "cash" })).toEqual([])
      expect(recordPayment).not.toHaveBeenCalled()
    })

    it("records no payment when the invoice failed", async () => {
      vi.mocked(createInvoice).mockRejectedValue(refusal("Already billed."))
      expect(await billSale({ ...SALE, document: "invoice", method: "cash" })).toEqual([{ step: "invoice", reason: "Already billed." }])
      expect(recordPayment).not.toHaveBeenCalled()
    })

    it("reports only the payment when that failed", async () => {
      vi.mocked(recordPayment).mockRejectedValue(new Error("timeout"))
      expect(await billSale({ ...SALE, document: "invoice", method: "cash" })).toEqual([{ step: "payment", reason: UNCLEAR }])
    })
  })
})
