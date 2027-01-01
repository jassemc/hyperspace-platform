import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  confirmBooking,
  createBooking,
  getConfirmBookingCreditChoice,
  getCreateBookingCreditChoice,
  getUpdateBookingCreditChoice,
  updateBooking,
  validateBooking,
} from "@/lib/service"
import { confirmBookingAction, createBookingAction, updateBookingAction, validateBookingAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({
  confirmBooking: vi.fn(),
  createBooking: vi.fn(),
  updateBooking: vi.fn(),
  getConfirmBookingCreditChoice: vi.fn(),
  getCreateBookingCreditChoice: vi.fn(),
  getUpdateBookingCreditChoice: vi.fn(),
  validateBooking: vi.fn(),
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

describe("a booking whose answer got lost", () => {
  const plain = { ...newBooking, voucherCode: "" }
  const refusal = (type: string, detail = "x") => ({ status: 409, error: { type, detail } })

  it("may be saved, and so is its own time at the next try", async () => {
    vi.mocked(createBooking).mockRejectedValueOnce({ status: 503 })
    const lost = await createBookingAction({}, form(plain))
    expect(lost).toMatchObject({ success: false, unsure: true, error: expect.stringContaining("may or may not be saved") })

    vi.mocked(createBooking).mockRejectedValue(refusal("booking_conflict"))
    const again = await createBookingAction(lost, form(plain))
    expect(again).toMatchObject({ unsure: true, error: expect.stringContaining("may be saved already") })
    // By its name the form would say again that the time is taken.
    expect(again.problemType).toBeUndefined()
    expect(await createBookingAction({}, form(plain))).toMatchObject({ problemType: "booking_conflict" })
  })

  it("stays in doubt while staff answer a question or correct a field", async () => {
    vi.mocked(getCreateBookingCreditChoice).mockResolvedValue({ newCredits: 2 } as never)
    expect(await createBookingAction({ unsure: true }, form(plain))).toMatchObject({ creditQuestion: { newCredits: 2 }, unsure: true })
    expect(await createBookingAction({ unsure: true }, form({ ...plain, resourceId: "" }))).toMatchObject({ unsure: true })
  })

  it("is not in doubt when it was never sent, or clearly refused", async () => {
    vi.mocked(getCreateBookingCreditChoice).mockRejectedValue({ status: 503 })
    expect((await createBookingAction({}, form(plain))).unsure).toBeUndefined()
    vi.mocked(createBooking).mockRejectedValue(refusal("room_blocked"))
    expect((await createBookingAction({}, form({ ...plain, useCredits: "no" }))).unsure).toBeUndefined()
  })

  it("is the same for an edit and for a confirmation", async () => {
    const edit = form({ id: "b", voucherCode: CODE })
    vi.mocked(updateBooking).mockRejectedValueOnce(new TypeError("fetch failed")).mockRejectedValue(refusal("voucher_used"))
    const edited = await updateBookingAction({}, edit)
    expect(edited.unsure).toBe(true)
    expect((await updateBookingAction(edited, edit)).error).toContain("may be saved already")

    vi.mocked(confirmBooking).mockRejectedValueOnce({ status: 502 }).mockRejectedValue(refusal("booking_not_pending"))
    const confirmed = await confirmBookingAction({}, form({ id: "b" }))
    expect(confirmed.unsure).toBe(true)
    expect((await confirmBookingAction(confirmed, form({ id: "b" }))).error).toContain("may be confirmed already")
  })
})

it("shows the sentence of the API for a voucher that stopped working, before and at the save", async () => {
  const over = { status: 422, error: { type: "voucher_expired", detail: "The last day of voucher K7PM-4XQ2 was 31 Mar 2027" } }
  vi.mocked(validateBooking).mockRejectedValue(over)
  vi.mocked(createBooking).mockRejectedValue(over)
  for (const action of [validateBookingAction, createBookingAction]) {
    expect((await action({}, form(newBooking))).error).toBe("The last day of voucher K7PM-4XQ2 was 31 Mar 2027.")
  }
})
