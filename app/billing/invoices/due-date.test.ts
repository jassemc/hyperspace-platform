import { describe, expect, it } from "vitest"
import { formatCalendarDate } from "@/lib/format"
import { dueWithoutChoice } from "./due-date"

describe("dueWithoutChoice", () => {
  it("is today without days to pay", () => {
    expect(dueWithoutChoice(0, "2026-12-28").label).toBe("Today")
  })

  it("counts the days over the end of a year", () => {
    const due = dueWithoutChoice(30, "2026-12-28")
    expect(due.label).toBe(formatCalendarDate("2027-01-27"))
    expect(due.hint).toContain("in 30 days")
    expect(dueWithoutChoice(1, "2026-12-28").hint).toContain("in 1 day.")
  })

  it("does not say today when the settings are unknown", () => {
    const due = dueWithoutChoice(undefined, "2026-12-28")
    expect(`${due.label} ${due.hint}`).not.toMatch(/today/i)
  })
})
