import { describe, expect, it, vi } from "vitest"
import type { DiscountCodeDto, DiscountDto, VoucherDto } from "@/lib/service/HsService"
import { startingDiscounts, typedCode, unusableCode } from "./starting-discounts"

vi.mock("@/lib/service", () => ({}))

const offered = [{ id: "d-1", code: "STUDENT" }, { id: "d-2", code: "SUMMER26" }] as DiscountDto[]
const plan = { id: "p-1", kind: "recurring" as const }
const chosen = (discountId: string) => [{ discountId, lastDay: "" }]
const voucher = (over: Partial<VoucherDto> = {}) => ({ id: "v-1", code: "K7PM-4XQ2", kind: "plan", scope: { all: true, ids: [] }, ...over }) as VoucherDto
const answer = (over: Partial<DiscountCodeDto>): DiscountCodeDto => ({ type: "voucher", usable: true, reason: null, discount: null, voucher: null, ...over })
const open = answer({ voucher: voucher() })
const used = answer({ usable: false, reason: "used", voucher: voucher({ usedAt: "2027-01-03T10:00:00Z" }) })
const unknown = answer({ type: "unknown", usable: false })

const starts = (theirCode: string | null, offerCode: string | null, found?: DiscountCodeDto) =>
  startingDiscounts(offered, { theirCode, offerCode, answer: found, plan })

describe("startingDiscounts", () => {
  it("starts with the code they typed, else the offer of the website", () => {
    expect(starts(" student ", "SUMMER26")).toEqual(chosen("d-1"))
    expect(starts(null, "SUMMER26")).toEqual(chosen("d-2"))
    expect(starts("ABC", "SUMMER26", unknown)).toEqual(chosen("d-2"))
    expect(starts("ABC", null, unknown)).toEqual([])
    expect(starts(null, null)).toEqual([])
  })

  it("starts with an open voucher they typed", () => {
    expect(starts("k7pm4xq2", "SUMMER26", open)).toEqual([{ voucher: voucher(), lastDay: "" }])
  })

  it.each([
    ["was used", used],
    ["is for a room", answer({ voucher: voucher({ kind: "resource_rate" }) })],
    ["is for another plan", answer({ voucher: voucher({ scope: { all: false, ids: ["p-2"] } }) })],
  ])("leaves out a voucher that %s", (_, found) => {
    expect(starts("K7PM-4XQ2", "SUMMER26", found)).toEqual(chosen("d-2"))
  })
})

it("shows a voucher they typed in its readable form", () => {
  expect(typedCode("k7pm4xq2", open)).toBe("K7PM-4XQ2")
  expect(typedCode("abc", unknown)).toBe("abc")
  expect(typedCode("abc", undefined)).toBe("abc")
})

describe("unusableCode", () => {
  const said = (code: string | null, found?: DiscountCodeDto) => unusableCode(offered, { theirCode: code, answer: found, plan })

  it("says why the code they typed gives them nothing", () => {
    expect(said("k7pm4xq2", used)).toBe("They typed K7PM-4XQ2. This voucher was used on 3 Jan 2027.")
    expect(said("ABC", unknown)).toBe("They typed ABC. This code does not exist.")
    expect(said("LOYAL", answer({ type: "discount", discount: { code: "LOYAL", kind: "plan" } as DiscountDto }))).toBe("They typed LOYAL. It is not for this plan.")
    const freeHours = { code: "2FREEHOURS", kind: "resource_rate", freeCount: 2 } as DiscountDto
    expect(said("2FREEHOURS", answer({ type: "discount", discount: freeHours }))).toBe("They typed 2FREEHOURS. 2FREEHOURS gives free time in a room, which is for one booking.")
    expect(said("K7PM-4XQ2", answer({ voucher: voucher({ scope: { all: false, ids: [] } }) }))).toBe(
      "They typed K7PM-4XQ2. Voucher K7PM-4XQ2 is not for this plan."
    )
  })

  it("has nothing to say about one that counts, or when they typed none", () => {
    expect(said("student")).toBeNull()
    expect(said("K7PM-4XQ2", open)).toBeNull()
    expect(said(null)).toBeNull()
  })
})
