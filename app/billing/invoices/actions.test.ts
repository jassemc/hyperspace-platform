import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { createInvoice, recordPayment, voidInvoice } from "@/lib/service"
import { createInvoiceAction, recordPaymentAction, voidInvoiceAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/service", () => ({ createInvoice: vi.fn(), recordPayment: vi.fn(), voidInvoice: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}

const ACTIONS = [
  ["create", createInvoiceAction, form({ memberId: "m1", chargeIds: "c1" })],
  ["pay", recordPaymentAction, form({ id: "i1", amount: "10", method: "cash" })],
  ["void", voidInvoiceAction, form({ id: "i1" })],
] as const

const failWith = (error: Error) => {
  for (const call of [createInvoice, recordPayment, voidInvoice]) vi.mocked(call).mockRejectedValue(error)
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
