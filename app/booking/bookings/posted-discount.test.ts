import { describe, expect, it } from "vitest"
import { postedChange } from "./posted-discount"

describe("postedChange", () => {
  const change = (fields: Record<string, string>) => {
    const data = new FormData()
    for (const [name, value] of Object.entries({ discountId: "", voucherCode: "", currentDiscountId: "", currentVoucherCode: "", ...fields })) data.set(name, value)
    return postedChange(data)
  }

  it("is nothing when the choice was left alone", () => {
    expect(change({})).toEqual({})
    expect(change({ discountId: "d-1", currentDiscountId: "d-1" })).toEqual({})
    expect(change({ voucherCode: "K7PM-4XQ2", currentVoucherCode: "K7PM-4XQ2" })).toEqual({})
  })

  it("names the one that was taken off, as the API keeps a voucher otherwise", () => {
    expect(change({ currentVoucherCode: "K7PM-4XQ2" })).toEqual({ voucherCode: null })
    expect(change({ currentDiscountId: "d-1" })).toEqual({ discountId: null })
  })

  it("sends only the new one, never both", () => {
    expect(change({ voucherCode: "K7PM-4XQ2", currentDiscountId: "d-1" })).toEqual({ voucherCode: "K7PM-4XQ2" })
    expect(change({ discountId: "d-1", currentVoucherCode: "K7PM-4XQ2" })).toEqual({ discountId: "d-1" })
  })
})
