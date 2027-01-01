import { describe, expect, it } from "vitest"
import { correctionNote, costsMore, leavingNote, type LeavingTerms } from "./leaving"

const terms = (over: Partial<LeavingTerms> = {}): LeavingTerms => ({
  secondHalfDayFrom: "2026-07-13T12:00:00.000Z",
  secondHalfDaySpent: false,
  creditAvailable: true,
  timeZone: "Africa/Tunis",
  ...over,
})
const at = (utc: string) => new Date(`2026-07-13T${utc}:00.000Z`)

describe("when somebody leaves", () => {
  it("asks only past the middle of the day, and only while it is unpaid", () => {
    expect(costsMore(terms(), at("12:00"))).toBe(false)
    expect(costsMore(terms(), at("12:01"))).toBe(true)
    expect(costsMore(terms({ secondHalfDaySpent: true }), at("15:00"))).toBe(false)
    expect(costsMore(terms({ secondHalfDayFrom: null }), at("15:00"))).toBe(false)
  })

  it("says what the time costs, in local time", () => {
    expect(leavingNote(terms(), at("15:00"))).toEqual({ text: "They stayed past 13:00, so this uses a second half-day credit.", warn: true })
    expect(leavingNote(terms({ creditAvailable: false }), at("15:00"))?.text).toContain("Half a day stays unpaid")
    expect(leavingNote(terms(), at("11:00"))).toEqual({ text: "Up to 13:00 it is one half-day credit.", warn: false })
  })

  it("says when a correction gives a credit back", () => {
    expect(leavingNote(terms({ secondHalfDaySpent: true }), at("11:30"))?.text).toBe("The second half-day credit goes back to them.")
    expect(leavingNote(terms({ secondHalfDaySpent: true }), at("16:00"))?.text).toBe("Both half-days of this day are already paid.")
  })

  it("says nothing for a visit that is not paid with half-days", () => {
    expect(leavingNote(terms({ secondHalfDayFrom: null }), at("15:00"))).toBeNull()
  })
})

describe("what corrected times do to their credits", () => {
  it("warns before one more half-day is used, or stays unpaid", () => {
    expect(correctionNote({ creditChange: 1, creditAvailable: true })).toEqual({ text: "This uses one more half-day credit.", warn: true })
    expect(correctionNote({ creditChange: 1, creditAvailable: false })).toEqual({
      text: "This needs one more half-day credit, and they have none left. Half a day stays unpaid.",
      warn: true,
    })
  })

  it("says when one goes back, and nothing when the credits stay", () => {
    expect(correctionNote({ creditChange: -1, creditAvailable: false })).toEqual({ text: "One half-day credit goes back to them.", warn: false })
    expect(correctionNote({ creditChange: 0, creditAvailable: true })).toBeNull()
  })
})
