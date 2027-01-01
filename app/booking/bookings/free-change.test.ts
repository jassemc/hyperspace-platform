import { beforeEach, describe, expect, it, vi } from "vitest"
import { getUpdateBookingCreditChoice, updateBooking } from "@/lib/service"
import { checkFreeChangeAction, updateBookingAction } from "./actions"
import { freeChangeNote, freeChangeSummary, withoutCreditsLabel } from "./free-change"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ getUpdateBookingCreditChoice: vi.fn(), updateBooking: vi.fn() }))

const tray = { extraId: "x", name: "Coffee", priceHt: 25, vatRate: 19, totalTtc: 29.75 }

describe("freeChangeNote", () => {
  it("says what happens to the money", () => {
    expect(freeChangeNote(false, true, false)).toBe("Its charge is removed and credits are given back.")
    expect(freeChangeNote(false, true, true)).toBe("It is already on an invoice or receipt: a refund line is added, to bill on a credit note or a refund receipt.")
    expect(freeChangeNote(true, false, false)).toBe("It is charged at the price shown, like a new booking.")
    expect(freeChangeNote(true, true, true)).toBeNull()
    expect(freeChangeNote(false, false, true)).toBeNull()
  })
})

describe("withoutCreditsLabel", () => {
  it("keeps a price only when there is one to keep", () => {
    expect(withoutCreditsLabel({ editing: true, freeChanged: false })).toBe("Keep the price")
    expect(withoutCreditsLabel({ editing: true, freeChanged: true })).toBe("Pay without credits")
    expect(withoutCreditsLabel({ editing: false, freeChanged: false })).toBe("Pay without credits")
  })
})

describe("freeChangeSummary", () => {
  it("is free, or the room and the extras with VAT", () => {
    expect(freeChangeSummary(true, null)).toEqual({ lines: [], total: "Free", note: null })
    const { lines, total, ht } = freeChangeSummary(false, { credits: 0, roomHt: 40, roomTtc: 47.6, extras: [tray], totalHt: 65, totalTtc: 77.35 })
    expect(lines).toEqual([{ label: "Room", amount: "47.6 TND" }, { label: "Coffee", amount: "29.75 TND" }])
    expect([total, ht]).toEqual(["77.35 TND TTC", "65 TND HT"])
  })

  it("names the credits of a room only credits can pay", () => {
    expect(freeChangeSummary(false, { credits: 2, roomHt: null, roomTtc: null, extras: [], totalHt: 0, totalTtc: 0 }).lines).toEqual([{ label: "Room", amount: "2 hours of credit" }])
  })
})

describe("saving an edit", () => {
  const form = (fields: Record<string, string>) => {
    const data = new FormData()
    for (const [name, value] of Object.entries({ id: "b-1", ...fields })) data.set(name, value)
    return data
  }
  const sent = () => vi.mocked(updateBooking).mock.lastCall?.[1]

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getUpdateBookingCreditChoice).mockResolvedValue({ newCredits: 0, hours: 1, withCredits: null, withoutCredits: null, sources: [], invoiceNumber: null })
  })

  it("sends free or paid only when it changed", async () => {
    await updateBookingAction({}, form({ currentIsFree: "no", currentFreeReason: "" }))
    expect(sent()).not.toHaveProperty("isFree")
    await updateBookingAction({}, form({ isFree: "on", freeReason: "staff", currentIsFree: "yes", currentFreeReason: "staff" }))
    expect(sent()).not.toHaveProperty("isFree")
    // A waiting booking has no such field at all.
    await updateBookingAction({}, form({}))
    expect(sent()).not.toHaveProperty("isFree")

    await updateBookingAction({}, form({ isFree: "on", freeReason: "goodwill", currentIsFree: "no", currentFreeReason: "" }))
    expect(sent()).toMatchObject({ isFree: true, freeReason: "goodwill" })
    await updateBookingAction({}, form({ isFree: "on", freeReason: "goodwill", currentIsFree: "yes", currentFreeReason: "staff" }))
    expect(sent()).toMatchObject({ isFree: true, freeReason: "goodwill" })
    await updateBookingAction({}, form({ currentIsFree: "yes", currentFreeReason: "staff" }))
    expect(sent()).toMatchObject({ isFree: false })
    expect(sent()).not.toHaveProperty("freeReason")
  })

  it("does not save a free booking without a reason, but can check it", async () => {
    const data = form({ isFree: "on", freeReason: "", currentIsFree: "no", currentFreeReason: "" })
    expect(await updateBookingAction({}, data)).toMatchObject({ success: false })
    expect(updateBooking).not.toHaveBeenCalled()
    expect(await checkFreeChangeAction(data)).toEqual({ success: true, freeChange: { price: null, billed: false } })
  })
})
