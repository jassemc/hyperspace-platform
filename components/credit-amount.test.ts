import { describe, expect, it } from "vitest"
import { creditAmount } from "./credit-amount"

describe("creditAmount", () => {
  it("draws one hexagon a credit below five, without a figure", () => {
    expect(creditAmount(4)).toEqual({ hexagons: 4, figure: null })
    expect(creditAmount(-2)).toEqual({ hexagons: 2, figure: null })
  })

  it("draws a pile with the figure from five on", () => {
    expect(creditAmount(5)).toEqual({ hexagons: 4, figure: "5" })
    expect(creditAmount(-120)).toEqual({ hexagons: 4, figure: "120" })
  })

  it("writes the figure of part of a credit, which hexagons cannot show", () => {
    expect(creditAmount(1.5)).toEqual({ hexagons: 1, figure: "1.5" })
    expect(creditAmount(-0.5)).toEqual({ hexagons: 1, figure: "0.5" })
  })
})
