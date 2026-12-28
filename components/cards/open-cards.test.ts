import { describe, expect, it } from "vitest"
import { isCardOpen, toggleCard, type OpenCards } from "./open-cards"

const none: OpenCards = { others: [], address: null }

describe("toggleCard", () => {
  it("opens a card and names it in the address", () => {
    expect(toggleCard(none, "a")).toEqual({ others: [], address: "a" })
  })

  it("keeps the card that was open, so that two can be compared and nothing jumps", () => {
    const both = toggleCard({ others: [], address: "a" }, "b")
    expect(both).toEqual({ others: ["a"], address: "b" })
    expect([isCardOpen(both, "a"), isCardOpen(both, "b"), isCardOpen(both, "c")]).toEqual([true, true, false])
  })

  it("closes only the card clicked", () => {
    expect(toggleCard({ others: ["a"], address: "b" }, "a")).toEqual({ others: [], address: "b" })
    expect(toggleCard({ others: ["a"], address: "b" }, "b")).toEqual({ others: ["a"], address: null })
  })

  it("closes a card that is open twice over, after coming back to it", () => {
    expect(toggleCard({ others: ["a"], address: "a" }, "a")).toEqual({ others: [], address: null })
  })
})
