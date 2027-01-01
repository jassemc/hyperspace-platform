import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  confirmBooking,
  createBooking,
  getConfirmBookingCreditChoice,
  getCreateBookingCreditChoice,
  getUpdateBookingCreditChoice,
  updateBooking,
} from "@/lib/service"
import { confirmBookingAction, createBookingAction, updateBookingAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({
  confirmBooking: vi.fn(),
  createBooking: vi.fn(),
  updateBooking: vi.fn(),
  getConfirmBookingCreditChoice: vi.fn(),
  getCreateBookingCreditChoice: vi.fn(),
  getUpdateBookingCreditChoice: vi.fn(),
}))

const CODE = "K7PM-4XQ2"
const LARGER = "Their own discount is larger, so the voucher stays open."
const own = { code: "MEMBER50", source: "membership", voucherCode: null, amountHt: -20 }
const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries(fields)) data.set(name, value)
  return data
}
const newBooking = { resourceId: "r", memberId: "m", startsAt: "2027-02-01T09:00", endsAt: "2027-02-01T12:00", timeZone: "Africa/Tunis", discountId: "", voucherCode: CODE }

beforeEach(() => {
  vi.resetAllMocks()
  for (const ask of [getConfirmBookingCreditChoice, getCreateBookingCreditChoice, getUpdateBookingCreditChoice]) vi.mocked(ask).mockResolvedValue({ newCredits: 0 } as never)
  for (const save of [createBooking, updateBooking, confirmBooking]) vi.mocked(save).mockResolvedValue({ voucherCode: null, appliedDiscount: own, priceHt: 20 } as never)
})

describe("a booking with a voucher", () => {
  it("sends the code with a new one, and says when it was not needed", async () => {
    expect(await createBookingAction({}, form(newBooking))).toEqual({ success: true, note: LARGER })
    expect(createBooking).toHaveBeenCalledWith(expect.objectContaining({ voucherCode: CODE, discountId: undefined }))
  })

  it("sends no code with a free one", async () => {
    expect(await createBookingAction({}, form({ ...newBooking, isFree: "on", freeReason: "staff" }))).toEqual({ success: true, note: undefined })
    expect(vi.mocked(createBooking).mock.calls[0][0].voucherCode).toBeUndefined()
  })

  it("takes it off an edited one by name", async () => {
    await updateBookingAction({}, form({ id: "b", discountId: "", voucherCode: "", currentDiscountId: "", currentVoucherCode: CODE }))
    expect(updateBooking).toHaveBeenCalledWith("b", expect.objectContaining({ voucherCode: null }))
  })

  it("leaves it alone when nobody touched it", async () => {
    vi.mocked(updateBooking).mockResolvedValue({ voucherCode: CODE } as never)
    expect(await updateBookingAction({}, form({ id: "b", discountId: "", voucherCode: CODE, currentDiscountId: "", currentVoucherCode: CODE }))).toEqual({ success: true, note: undefined })
    expect(vi.mocked(updateBooking).mock.calls[0][1]).not.toHaveProperty("voucherCode")
  })

  it("sends no new code with one that is made free", async () => {
    vi.mocked(updateBooking).mockResolvedValue({ isFree: true, voucherCode: null, appliedDiscount: null, priceHt: null } as never)
    const free = { id: "b", isFree: "on", freeReason: "staff", currentIsFree: "no", discountId: "", voucherCode: CODE, currentDiscountId: "" }
    expect(await updateBookingAction({}, form({ ...free, currentVoucherCode: "" }))).toEqual({ success: true, note: "The booking is free, so the voucher stays open." })
    expect(vi.mocked(updateBooking).mock.calls[0][1]).not.toHaveProperty("voucherCode")
    expect(vi.mocked(updateBooking).mock.calls[0][1]).toMatchObject({ isFree: true })
  })

  it("is confirmed with the code alone", async () => {
    expect(await confirmBookingAction({}, form({ id: "b", voucherCode: CODE }))).toEqual({ success: true, note: LARGER })
    expect(confirmBooking).toHaveBeenCalledWith("b", { voucherCode: CODE, useCredits: undefined })
  })

  it("drops the discount that was kept for it only when staff took that one off", async () => {
    await confirmBookingAction({}, form({ id: "b", discountId: "" }))
    expect(confirmBooking).toHaveBeenLastCalledWith("b", { discountId: null, useCredits: undefined })
    await confirmBookingAction({}, form({ id: "b" }))
    expect(confirmBooking).toHaveBeenLastCalledWith("b", { useCredits: undefined })
  })
})
