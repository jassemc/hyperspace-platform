import { describe, expect, it } from "vitest"
import { byCategory, sumSpent } from "./running-costs"

const row = (categoryId: string, month: string, amount: number, name = categoryId) => ({ categoryId, name, month, amount })
const MONTHS = ["2026-10", "2026-11", "2026-12"]

describe("byCategory", () => {
  it("gives every month a figure, and puts the largest category first", () => {
    expect(byCategory([row("Supplies", "2026-12", 86.4), row("Rent", "2026-10", 900), row("Rent", "2026-12", 900)], MONTHS)).toEqual([
      { id: "Rent", name: "Rent", perMonth: [900, 0, 900], total: 1800 },
      { id: "Supplies", name: "Supplies", perMonth: [0, 0, 86.4], total: 86.4 },
    ])
  })

  it("adds without the noise of floating point", () => {
    expect(byCategory([row("a", "2026-10", 0.1), row("a", "2026-11", 0.2)], MONTHS)[0].total).toBe(0.3)
  })

  it("keeps two categories apart by id, not by name", () => {
    expect(byCategory([row("1", "2026-10", 5, "Other"), row("2", "2026-10", 6, "Other")], MONTHS)).toHaveLength(2)
  })

  it("leaves out a category with nothing in these months", () => {
    expect(byCategory([row("a", "2026-10", 0), row("b", "2025-01", 7)], MONTHS)).toEqual([])
  })
})

describe("sumSpent", () => {
  it("adds the months to the millime", () => {
    expect(sumSpent([])).toBe(0)
    expect(sumSpent([{ spent: 0.1 }, { spent: 0.2 }])).toBe(0.3)
    expect(sumSpent([{ spent: 900 }, { spent: 0.001 }, { spent: 86.4 }])).toBe(986.401)
  })
})
