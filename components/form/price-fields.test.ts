import { describe, expect, it } from "vitest"
import { startPrice } from "./price-fields"

describe("startPrice", () => {
  it("starts a new price with the VAT rate from the settings", () => {
    expect(startPrice(null, 7)).toEqual({ priceHt: "", vatRate: "7" })
  })

  it("keeps the rate a price has, also 0", () => {
    expect(startPrice({ priceHt: 10, vatRate: 0 }, 7)).toEqual({ priceHt: "10", vatRate: "0" })
  })
})
