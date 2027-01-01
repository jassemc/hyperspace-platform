import { describe, expect, it, vi } from "vitest"
import type { BookingDto, DiscountCodeDto, DiscountDto, ResourceDto, VoucherDto } from "@/lib/service/HsService"
import { type BookingChoice, choiceOf, choiceProblem, chosenFrom, confirmedWith, freeNote, roomDiscounts, startingChoice, typedNote } from "./discount-lookup"

vi.mock("@/lib/service", () => ({}))

const room = (bookingMode: "hourly" | "daily", rateIds = ["r-1"]) =>
  ({ rates: rateIds.map((id) => ({ id })), resourceType: { bookingMode } }) as unknown as ResourceDto
const byTheHour = room("hourly")
const byTheDay = room("daily")

const discount = (code: string, over: Partial<DiscountDto> = {}) =>
  ({ id: code.toLowerCase(), code, kind: "resource_rate", status: "active", percentOff: 10, appliesToAll: true, resourceRateIds: [], ...over }) as DiscountDto
const hours = discount("2FREEHOURS", { percentOff: null, freeCount: 2, freeUnit: "hour" })
const day = discount("FREEDAY", { percentOff: null, freeCount: 1, freeUnit: "day" })
const voucher = (over: Partial<VoucherDto> = {}) =>
  ({
    id: "v-1", code: "K7PM-4XQ2", discountCode: "2FREEHOURS", kind: "resource_rate", state: "open", percentOff: null, amountOffHt: null,
    freeCount: 2, freeUnit: "hour", scope: { all: true, ids: [] }, ...over,
  }) as VoucherDto
const answer = (over: Partial<DiscountCodeDto>): DiscountCodeDto => ({ type: "voucher", usable: true, reason: null, discount: null, voucher: null, ...over })
const chosenVoucher = (over?: Partial<VoucherDto>) => (chosenFrom({ voucher: voucher(over) }, byTheHour) as { choice: BookingChoice }).choice

describe("roomDiscounts", () => {
  const codes = (offered: DiscountDto[], of: ResourceDto) => roomDiscounts(offered, of).map(({ code }) => code)

  it("offers free hours only for a room by the hour, and free days only for one by the day", () => {
    const all = [discount("TEN"), hours, day]
    expect(codes(all, byTheHour)).toEqual(["TEN", "2FREEHOURS"])
    expect(codes(all, byTheDay)).toEqual(["TEN", "FREEDAY"])
  })

  it("leaves out those for other prices, and those outside their dates", () => {
    const some = [
      discount("THIS", { appliesToAll: false, resourceRateIds: ["r-1"] }),
      discount("OTHER", { appliesToAll: false, resourceRateIds: ["r-2"] }),
      discount("OVER", { validUntil: "2020-01-01" }),
    ]
    expect(codes(some, byTheHour)).toEqual(["THIS"])
  })
})

describe("chosenFrom", () => {
  it("takes a voucher or a discount that fits the room", () => {
    expect(chosenVoucher()).toMatchObject({ voucherCode: "K7PM-4XQ2", title: "2FREEHOURS", detail: "Voucher K7PM-4XQ2, 2 free hours" })
    expect(chosenFrom({ discount: discount("TEN") }, byTheHour)).toEqual({ choice: { discountId: "ten", code: "TEN" } })
  })

  it("says why one does not fit", () => {
    const refused = (found: Parameters<typeof chosenFrom>[0], of: ResourceDto) => (chosenFrom(found, of) as { refused: string }).refused
    expect(refused({ voucher: voucher() }, byTheDay)).toBe("Voucher K7PM-4XQ2 gives free hours, and this room is booked by the day.")
    expect(refused({ discount: day }, byTheHour)).toBe("FREEDAY gives free days, and this room is booked by the hour.")
    expect(refused({ voucher: voucher({ scope: { all: false, ids: ["r-2"] } }) }, byTheHour)).toBe("Voucher K7PM-4XQ2 is not for this room.")
  })
})

describe("choiceOf", () => {
  it("names the voucher of a saved booking like one that was just added", () => {
    const saved = choiceOf({ voucherCode: "K7PM-4XQ2", appliedDiscount: { code: "2FREEHOURS" }, discount: null } as unknown as BookingDto)
    expect(saved).toEqual({ voucherCode: "K7PM-4XQ2", title: "2FREEHOURS", detail: "Voucher K7PM-4XQ2" })
  })
})

describe("confirmedWith", () => {
  const stored = { discountId: "d-9", code: "LOYAL5" }
  const given = (over: Partial<Parameters<typeof confirmedWith>[0]>) => confirmedWith({ isFree: false, kept: false, touched: false, choice: null, ...over })

  it("leaves out the discount that was kept, and sends null once it is taken off", () => {
    expect(given({ kept: true, choice: stored })).toEqual({})
    expect(given({ kept: true, touched: true })).toEqual({ discountId: null })
    expect(given({ touched: true })).toEqual({})
  })
  it("sends the one that is chosen", () => {
    expect(given({ choice: chosenVoucher() })).toEqual({ voucherCode: "K7PM-4XQ2" })
    expect(given({ kept: true, touched: true, choice: stored })).toEqual({ discountId: "d-9" })
  })
  it("sends nothing with a free one, and says that the voucher stays open", () => {
    expect(given({ isFree: true, touched: true, kept: true, choice: chosenVoucher() })).toEqual({})
    expect(freeNote(chosenVoucher())).toBe("A free booking uses no voucher, so K7PM-4XQ2 stays open.")
    expect(freeNote(stored)).toBeNull()
    expect(freeNote(null)).toBeNull()
  })
})

describe("choiceProblem", () => {
  it("is about a voucher that stayed when another room was chosen", () => {
    expect(choiceProblem(chosenVoucher(), byTheHour)).toBeNull()
    expect(choiceProblem(chosenVoucher(), byTheDay)).toBe("Voucher K7PM-4XQ2 gives free hours, and this room is booked by the day.")
  })

  it("has nothing against the voucher the booking has already, nor before a room is chosen", () => {
    const other = chosenVoucher()
    expect(choiceProblem(other, byTheDay, "K7PM-4XQ2")).toBeNull()
    expect(choiceProblem(other, undefined)).toBeNull()
    expect(choiceProblem(null, byTheDay)).toBeNull()
  })
})

describe("the code they typed on the website", () => {
  const kept = null

  it("is named and chosen when it can be used", () => {
    const given = answer({ voucher: voucher() })
    expect(typedNote("k7pm4xq2", given, byTheHour)).toBe("They typed K7PM-4XQ2, a voucher: 2 free hours.")
    expect(startingChoice({ kept, answer: given, room: byTheHour })).toMatchObject({ voucherCode: "K7PM-4XQ2" })
    const ten = answer({ type: "discount", discount: discount("TEN") })
    expect(typedNote("TEN", ten, byTheHour)).toBe("They typed TEN: 10% off.")
    expect(startingChoice({ kept, answer: ten, room: byTheHour })).toEqual({ discountId: "ten", code: "TEN" })
  })

  it.each<[string, DiscountCodeDto]>([
    ["They typed SUMMER. This code does not exist.", answer({ type: "unknown", usable: false })],
    ["They typed K7PM-4XQ2. This voucher was used on 3 Jan 2027.", answer({ usable: false, reason: "used", voucher: voucher({ usedAt: "2027-01-03T10:00:00Z" }) })],
    ["They typed K7PM-4XQ2. This voucher is for a membership, not for a room.", answer({ voucher: voucher({ kind: "plan" }) })],
    ["They typed FREEDAY. FREEDAY gives free days, and this room is booked by the hour.", answer({ type: "discount", discount: day })],
  ])("says: %s", (words, given) => {
    expect(typedNote("SUMMER", given, byTheHour)).toBe(words)
    expect(startingChoice({ kept, answer: given, room: byTheHour })).toBeNull()
  })

  it("gives way to the discount staff chose before", () => {
    const stored = { discountId: "d-9", code: "LOYAL5", percentOff: 5, amountOffHt: null }
    expect(startingChoice({ kept: stored, answer: answer({ voucher: voucher() }), room: byTheHour })).toEqual({ discountId: "d-9", code: "LOYAL5" })
  })

  it("does not need the room for the discount that was kept, or to name the code", () => {
    const stored = { discountId: "d-9", code: "LOYAL5", percentOff: 5, amountOffHt: null }
    const given = answer({ voucher: voucher() })
    expect(startingChoice({ kept: stored, answer: given, room: undefined })).toEqual({ discountId: "d-9", code: "LOYAL5" })
    expect(startingChoice({ kept, answer: given, room: undefined })).toBeNull()
    expect(typedNote("k7pm4xq2", given, undefined)).toBe("They typed K7PM-4XQ2.")
  })
})
