import { beforeEach, describe, expect, it, vi } from "vitest"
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

  it("still checks them in when the ticket failed", async () => {
    vi.mocked(createTicket).mockRejectedValue(new Error("timeout"))
    const state = await sellPassAction({}, form({ document: "ticket", method: "cash", checkIn: "on" }))
    expect(state).toMatchObject({ success: false, sold: { memberId: "m-1", unfinished: [{ step: "ticket" }] } })
    expect(checkIn).toHaveBeenCalledTimes(1)
  })
})
