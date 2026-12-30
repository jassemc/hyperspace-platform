import { describe, expect, it } from "vitest"
import { capitalised, counted, percent, shareText, signed } from "./figures-text"

describe("counted", () => {
  it("writes one and many", () => {
    expect(counted(1, "invoice")).toBe("1 invoice")
    expect(counted(0, "invoice")).toBe("0 invoices")
    expect(counted(2, "opportunity", "opportunities")).toBe("2 opportunities")
  })
})

describe("percent", () => {
  it("writes a fraction as a whole percentage", () => expect(percent(0.714)).toBe("71%"))
})

describe("shareText", () => {
  it.each([
    [1, 3, "33%"],
    [6, 19, "32%"],
    [0, 4, "0%"],
    [-5, 10, "0%"],
    [5, 0, "–"],
    [0, 0, "–"],
  ])("shares %d of %d", (part, total, text) => expect(shareText(part, total)).toBe(text))
})

describe("signed", () => {
  it.each([
    [3, "+3"],
    [0, "0"],
    [-2, "-2"],
  ])("signs %d", (change, text) => expect(signed(change)).toBe(text))
})

describe("capitalised", () => {
  it("raises the first letter only", () => {
    expect(capitalised("website")).toBe("Website")
    expect(capitalised("LinkedIn ad")).toBe("LinkedIn ad")
    expect(capitalised("")).toBe("")
  })
})
