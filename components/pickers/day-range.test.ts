import { describe, expect, it } from "vitest"
import { nextRange } from "./day-range"

describe("nextRange", () => {
  it("takes the first day, then the last one, then starts over", () => {
    expect(nextRange(null, "2027-01-04")).toEqual({ from: "2027-01-04", to: null })
    expect(nextRange({ from: "2027-01-04", to: null }, "2027-01-31")).toEqual({ from: "2027-01-04", to: "2027-01-31" })
    expect(nextRange({ from: "2027-01-04", to: "2027-01-31" }, "2027-02-10")).toEqual({ from: "2027-02-10", to: null })
  })

  it("starts over from an earlier day, and makes one day of the same day twice", () => {
    expect(nextRange({ from: "2027-01-04", to: null }, "2027-01-02")).toEqual({ from: "2027-01-02", to: null })
    expect(nextRange({ from: "2027-01-04", to: null }, "2027-01-04")).toEqual({ from: "2027-01-04", to: "2027-01-04" })
  })
})
