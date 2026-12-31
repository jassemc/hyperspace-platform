import { expect, it } from "vitest"
import type { DiscountDto } from "@/lib/service/HsService"
import { startingDiscounts, unusableCode } from "./starting-discounts"

const offered = [{ id: "d-1", code: "STUDENT" }, { id: "d-2", code: "SUMMER26" }] as DiscountDto[]
const chosen = (discountId: string) => [{ discountId, lastDay: "" }]

it("starts with the code they typed, else the offer of the website", () => {
  expect(startingDiscounts(offered, { theirCode: " student ", offerCode: "SUMMER26" })).toEqual(chosen("d-1"))
  expect(startingDiscounts(offered, { theirCode: null, offerCode: "SUMMER26" })).toEqual(chosen("d-2"))
  expect(startingDiscounts(offered, { theirCode: "ABC", offerCode: "SUMMER26" })).toEqual(chosen("d-2"))
  expect(startingDiscounts(offered, { theirCode: "ABC", offerCode: null })).toEqual([])
  expect(startingDiscounts(offered, { theirCode: null, offerCode: null })).toEqual([])
})

it("names a code of theirs that no discount has", () => {
  expect(unusableCode(offered, "ABC")).toBe("They typed ABC, which is not a discount that can be used.")
  expect(unusableCode(offered, "student")).toBeNull()
  expect(unusableCode(offered, null)).toBeNull()
})
