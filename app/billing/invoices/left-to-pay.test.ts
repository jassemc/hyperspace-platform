import { describe, expect, it } from "vitest"
import { leftToPay } from "./left-to-pay"

describe("leftToPay", () => {
  it("takes the payments off the total", () => {
    expect(leftToPay({ totalTtc: 1000, paid: 400 })).toBe(600)
  })

  it("does not leak floating point noise into the payment form", () => {
    expect(leftToPay({ totalTtc: 0.3, paid: 0.1 })).toBe(0.2)
  })

  it("is zero for a credit note, which nobody pays", () => {
    expect(leftToPay({ totalTtc: -100, paid: 0 })).toBe(0)
  })
})
