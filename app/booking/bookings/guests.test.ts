import { describe, expect, it } from "vitest"
import { guestNames, guestsProblem } from "./guests"

describe("guestNames", () => {
  it("reads one name per line, without the empty ones", () => {
    expect(guestNames("  Amira Ben Salah \r\n\n Youssef\n")).toEqual(["Amira Ben Salah", "Youssef"])
    expect(guestNames("  \n")).toEqual([])
  })
})

describe("guestsProblem", () => {
  it("accepts up to 50 names", () => {
    expect(guestsProblem("")).toBeNull()
    expect(guestsProblem(Array(50).fill("Amira").join("\n"))).toBeNull()
    expect(guestsProblem(Array(51).fill("Amira").join("\n"))).toBe("At most 50 guests fit on one booking. There are 51 here.")
  })
  it("notices a whole list on one line", () => {
    expect(guestsProblem("Amira, ".repeat(20))).toMatch(/^Put each guest on a line/)
    expect(guestsProblem("a".repeat(120))).toBeNull()
  })
})
