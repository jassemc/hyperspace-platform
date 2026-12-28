import { describe, expect, it } from "vitest"
import { firstPhoto, fitWithin } from "./room-photo"

describe("fitWithin", () => {
  it("makes a large photo smaller and keeps its shape", () => {
    expect(fitWithin(4032, 3024, 1920)).toEqual({ width: 1920, height: 1440 })
    expect(fitWithin(3024, 4032, 1920)).toEqual({ width: 1440, height: 1920 })
  })

  it("never makes a small one larger", () => {
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 })
  })

  it("keeps at least one pixel of a very long one", () => {
    expect(fitWithin(10000, 2, 1920)).toEqual({ width: 1920, height: 1 })
  })
})

describe("firstPhoto", () => {
  const file = (type: string) => new File(["x"], "file", { type })

  it("takes the first picture among the files that were dropped", () => {
    const photo = file("image/png")
    expect(firstPhoto([file("application/pdf"), photo, file("image/jpeg")])).toBe(photo)
  })

  it("takes nothing when none can be used", () => {
    expect(firstPhoto([file("application/pdf"), file("image/svg+xml")])).toBeNull()
    expect(firstPhoto([])).toBeNull()
  })
})
