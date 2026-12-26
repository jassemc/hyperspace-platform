import { describe, expect, it } from "vitest"
import { toSlug } from "./slug"

describe("toSlug", () => {
  it.each([
    ["Meeting Room", "meeting_room"],
    ["  Café & thé  ", "cafe_the"],
    ["already_fine", "already_fine"],
    // The API wants a letter first.
    ["3D printer", "n_3d_printer"],
    ["قاعة", ""],
  ])("turns %j into %j", (name, slug) => {
    expect(toSlug(name)).toBe(slug)
  })
})
