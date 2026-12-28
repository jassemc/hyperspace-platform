import { describe, expect, it } from "vitest"
import { AMENITY_ICONS, ROOM_ICONS, sameIcon } from "./named-icon"

describe("the icons to choose from", () => {
  it("offers each drawing once", () => {
    for (const icons of [AMENITY_ICONS, ROOM_ICONS]) {
      for (const { value } of icons) expect(icons.filter((other) => sameIcon(other.value, value))).toHaveLength(1)
    }
  })

  it("finds the drawing of a name that is not offered itself", () => {
    expect(AMENITY_ICONS.filter(({ value }) => sameIcon(value, "tv")).map(({ label }) => label)).toEqual(["Screen"])
  })

  it("does not take an unknown name for a drawing", () => {
    expect(AMENITY_ICONS.some(({ value }) => sameIcon(value, "rocket"))).toBe(false)
    expect(sameIcon(null, null)).toBe(true)
  })
})
