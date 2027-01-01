import { describe, expect, it } from "vitest"
import { startPrice, typedTtc } from "./price-fields"

describe("startPrice", () => {
  it("starts a new price with the VAT rate from the settings", () => {
    expect(startPrice(null, 7)).toEqual({ priceHt: "", vatRate: "7" })
  })

  it("keeps the rate a price has, also 0", () => {
    expect(startPrice({ priceHt: 10, vatRate: 0 }, 7)).toEqual({ priceHt: "10", vatRate: "0" })
  })
})

describe("typedTtc", () => {
  it("adds VAT to what is typed", () => {
    expect(typedTtc("159.664", 19)).toBe("190 TND TTC")
    expect(typedTtc("0", 19)).toBe("0 TND TTC")
    expect(typedTtc("-10", 7)).toBe("-10.7 TND TTC")
  })

  it("says nothing while there is no number", () => {
    expect(typedTtc(" ", 19)).toBeNull()
    expect(typedTtc("-", 19)).toBeNull()
  })
})
