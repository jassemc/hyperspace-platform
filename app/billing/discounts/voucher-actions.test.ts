import { beforeEach, describe, expect, it, vi } from "vitest"
import { revalidatePath } from "next/cache"
import { HttpError } from "@hscowork/service-generator/runtime"
import { cancelVoucher, createVouchers } from "@/lib/service"
import { cancelVoucherAction, createVouchersAction } from "./voucher-actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ cancelVoucher: vi.fn(), createVouchers: vi.fn() }))

const form = (fields: Record<string, string> = {}) => {
  const data = new FormData()
  const all = { discountId: "d-1", count: "1", givenTo: "nobody", validUntil: "2027-03-31", note: "", ...fields }
  for (const [name, value] of Object.entries(all)) data.set(name, value)
  return data
}
const sent = () => vi.mocked(createVouchers).mock.calls[0][0]

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(createVouchers).mockResolvedValue([{ code: "K7PM-4XQ2" }, { code: "EKE5-G5Y2" }] as never)
})

describe("createVouchersAction", () => {
  it("sends what was filled in and gives back the codes", async () => {
    const state = await createVouchersAction({}, form({ count: "2", note: " For the fair " }))
    expect(sent()).toEqual({ discountId: "d-1", count: 2, validUntil: "2027-03-31", note: "For the fair" })
    expect(state).toEqual({ success: true, codes: ["K7PM-4XQ2", "EKE5-G5Y2"] })
  })

  it("sends null for a cleared last day, as a missing one means the usual last day", async () => {
    await createVouchersAction({}, form({ validUntil: "" }))
    expect(sent().validUntil).toBeNull()
  })

  it("sends the person or the text, whichever was chosen", async () => {
    await createVouchersAction({}, form({ givenTo: "person", memberId: "m-1" }))
    expect(sent()).toMatchObject({ memberId: "m-1" })
    expect(sent().holderName).toBeUndefined()
    vi.mocked(createVouchers).mockClear()
    await createVouchersAction({}, form({ givenTo: "other", holderName: "Sara's friend" }))
    expect(sent()).toMatchObject({ holderName: "Sara's friend" })
    expect(sent().memberId).toBeUndefined()
  })

  it("asks for what is missing before anything is sent", async () => {
    const error = async (fields: Record<string, string>) => (await createVouchersAction({}, form(fields))).error
    expect(await error({ discountId: "" })).toBe("Choose a discount.")
    for (const count of ["0", "101", "1.5", ""]) expect(await error({ count })).toBe("Enter a whole number of vouchers, from 1 to 100.")
    expect(await error({ givenTo: "person" })).toBe("Choose the person it is given to.")
    expect(await error({ givenTo: "other" })).toBe("Write who it is given to.")
    expect(createVouchers).not.toHaveBeenCalled()
  })

  it("says why it is refused, and when it may be saved all the same", async () => {
    vi.mocked(createVouchers).mockRejectedValueOnce(new HttpError("x", 422, { type: "discount_not_eligible", detail: 'Discount "X" is archived or not in its dates' }))
    expect((await createVouchersAction({}, form())).error).toBe("This discount cannot be given any more. Choose another one.")
    expect(revalidatePath).not.toHaveBeenCalled()
    vi.mocked(createVouchers).mockRejectedValueOnce(new Error("timeout"))
    expect(await createVouchersAction({}, form())).toMatchObject({
      error: "No clear answer came back, so the vouchers may or may not be made. Look at the list before you try again.",
      unsure: true,
    })
    // They are sent to the list, so it has to be today's.
    expect(revalidatePath).toHaveBeenCalledWith("/billing/discounts")
  })
})

describe("cancelVoucherAction", () => {
  it("cancels the one that was asked for", async () => {
    expect(await cancelVoucherAction("v-1")).toEqual({ success: true })
    expect(cancelVoucher).toHaveBeenCalledWith("v-1")
  })

  it("says why it stays", async () => {
    vi.mocked(cancelVoucher).mockRejectedValueOnce(new HttpError("x", 409, { type: "voucher_used", detail: "x" }))
    expect((await cancelVoucherAction("v-1")).error).toBe("This voucher was used, so it cannot be cancelled.")
    vi.mocked(cancelVoucher).mockRejectedValueOnce(new Error("timeout"))
    expect((await cancelVoucherAction("v-1")).error).toBe("No clear answer came back. Look at the list before you try again.")
    expect(revalidatePath).toHaveBeenCalledWith("/billing/discounts")
  })
})
