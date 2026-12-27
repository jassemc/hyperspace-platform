import { expect, it } from "vitest"
import { matches } from "./find"

it("finds words in any order, without accents or capitals", () => {
  expect(matches("Café & pâtisserie, 25 TND", "patisserie cafe")).toBe(true)
  expect(matches("Meeting Room", "meeting desk")).toBe(false)
})

it("matches everything while nothing is typed", () => {
  expect(matches("Locker", "  ")).toBe(true)
})
