import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { primaryLocation } from "@/lib/locations"
import { checkIn, createInvoice, createMembership, createTicket, getListCharges, recordPayment } from "@/lib/service"
import { sellPassAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({
  checkIn: vi.fn(),
  createInvoice: vi.fn(),
  createMember: vi.fn(),
  createMembership: vi.fn(),
  createTicket: vi.fn(),
  getListCharges: vi.fn(),
  recordPayment: vi.fn(),
}))
vi.mock("@/lib/locations", () => ({ primaryLocation: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ memberId: "m-1", planId: "p-1", ...fields })) data.set(name, value)
  return data
}

describe("sellPassAction", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(createMembership).mockResolvedValue({ id: "ms-1" } as never)
    vi.mocked(getListCharges).mockResolvedValue({ results: [{ id: "c-1" }] } as never)
    vi.mocked(createInvoice).mockResolvedValue({ id: "i-1", totalTtc: 17 } as never)
    vi.mocked(checkIn).mockResolvedValue({} as never)
    vi.mocked(recordPayment).mockResolvedValue({} as never)
  })

  it("sells a pass with a ticket", async () => {
    expect(await sellPassAction({}, form({ document: "ticket", method: "cash" }))).toEqual({ success: true })
    expect(createTicket).toHaveBeenCalledWith(expect.objectContaining({ memberId: "m-1", chargeIds: ["c-1"], method: "cash" }))
    expect(createInvoice).not.toHaveBeenCalled()
  })

  it.each<Record<string, string>>([{}, { document: "later" }, { document: "receipt" }])("makes an invoice for %o", async (fields) => {
    expect(await sellPassAction({}, form({ ...fields, method: "cash" }))).toEqual({ success: true })
    expect(createInvoice).toHaveBeenCalledTimes(1)
    expect(recordPayment).toHaveBeenCalledTimes(1)
    expect(createTicket).not.toHaveBeenCalled()
  })

  it("sells nothing on a ticket that is not paid", async () => {
    expect(await sellPassAction({}, form({ document: "ticket", method: "" }))).toMatchObject({ success: false, error: "Choose how it is paid." })
    expect(createMembership).not.toHaveBeenCalled()
  })

  it("sells nothing on a ticket paid by withholding", async () => {
    expect(await sellPassAction({}, form({ document: "ticket", method: "withholding" }))).toMatchObject({ success: false, error: "Choose how it is paid." })
    expect(createMembership).not.toHaveBeenCalled()
  })

  it("never loses a sold pass to the location, which is read before the sale", async () => {
    vi.mocked(primaryLocation).mockResolvedValueOnce({ id: "l-1" } as never).mockRejectedValue(new Error("down"))
    expect(await sellPassAction({}, form({ document: "ticket", method: "cash", checkIn: "on" }))).toEqual({ success: true })
    expect(checkIn).toHaveBeenCalledExactlyOnceWith({ memberId: "m-1", locationId: "l-1" })
  })

  it("still checks them in when the ticket failed", async () => {
    vi.mocked(createTicket).mockRejectedValue(new Error("timeout"))
    const state = await sellPassAction({}, form({ document: "ticket", method: "cash", checkIn: "on" }))
    expect(state).toMatchObject({ success: false, sold: { memberId: "m-1", unfinished: [{ step: "ticket" }] } })
    expect(checkIn).toHaveBeenCalledTimes(1)
  })

  it("sells it with its discounts", async () => {
    const discounts = [{ discountId: "d-1" }, { voucherCode: "K7PM-4XQ2" }]
    await sellPassAction({}, form({ discounts: JSON.stringify(discounts) }))
    expect(vi.mocked(createMembership).mock.calls[0][0].discounts).toEqual(discounts)
  })

  it("sells nothing when the discounts cannot be read", async () => {
    expect(await sellPassAction({}, form({ discounts: "[{" }))).toMatchObject({ error: "The discounts could not be read. Close the form and open it again." })
    expect(createMembership).not.toHaveBeenCalled()
  })

  it("makes no document and takes no money for a pass with nothing to pay", async () => {
    vi.mocked(getListCharges).mockResolvedValue({ results: [{ id: "c-1", amountHt: 14, vat: 2.66 }, { id: "c-2", amountHt: -14, vat: -2.66 }] } as never)
    expect(await sellPassAction({}, form({ checkIn: "on" }))).toEqual({ success: true })
    for (const call of [createInvoice, createTicket, recordPayment]) expect(call).not.toHaveBeenCalled()
    expect(checkIn).toHaveBeenCalledTimes(1)
  })

  it("names a discount that is refused", async () => {
    vi.mocked(createMembership).mockRejectedValue(new HttpError("x", 422, { type: "discounts_not_combinable", detail: 'Discount "SUMMER" cannot be combined with "STUDENT"' }))
    expect(await sellPassAction({}, form({}))).toMatchObject({ error: "SUMMER cannot be combined with STUDENT." })
  })

  it("says that the pass may be sold when its voucher is used at the second try", async () => {
    const used = new HttpError("x", 409, { type: "voucher_used", detail: "Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership" })
    vi.mocked(createMembership).mockRejectedValueOnce(new Error("timeout")).mockRejectedValue(used)
    const first = await sellPassAction({}, form({}))
    expect(await sellPassAction(first, form({}))).toMatchObject({ error: "This voucher was just used, so the sale may be saved already. Look at the person’s page first." })
  })
})
