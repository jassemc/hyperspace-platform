import { describe, expect, it } from "vitest"
import { ownHoursProblem, readOwnHours } from "./own-hours"

const posted = (value?: string) => {
  const formData = new FormData()
  if (value !== undefined) formData.set("bookingTimes", value)
  return readOwnHours(formData)
}

describe("ownHoursProblem", () => {
  it("accepts a week with one open day", () => {
    expect(ownHoursProblem({ sun: [{ open: "09:00", close: "20:00" }] })).toBeNull()
  })

  it("refuses a week with no open day", () => {
    const refusal = "Open at least one day, or choose \"Same as the space\"."
    expect(ownHoursProblem({})).toBe(refusal)
    expect(ownHoursProblem({ mon: [] })).toBe(refusal)
  })

  it("refuses times that cannot be used", () => {
    expect(ownHoursProblem({ mon: [{ open: "20:00", close: "09:00" }] })).toBe("Monday closes before it opens.")
  })
})

describe("ownHoursProblem with an unfinished day", () => {
  it("names the day, which may not be the one on screen", () => {
    expect(ownHoursProblem({ mon: [{ open: "09:00", close: "19:00" }], tue: [{ open: "09:00", close: "" }] })).toBe("Fill in the times on Tuesday.")
  })
})

describe("readOwnHours", () => {
  it("clears the hours of a room that follows the space", () => {
    expect(posted("null")).toBeNull()
  })

  it("keeps the open days of a room with its own hours", () => {
    const sun = [{ open: "09:00", close: "20:00" }]
    expect(posted(JSON.stringify({ mon: [], sun }))).toEqual({ sun })
  })

  it("leaves the hours alone when the form did not ask", () => {
    expect(posted()).toBeUndefined()
    expect(posted("nonsense")).toBeUndefined()
  })
})
