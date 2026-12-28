import { describe, expect, it } from "vitest"
import { toSlug, typedSlug } from "./slug"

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

it("keeps a slug within what the API takes, without a loose end", () => {
  const slug = toSlug(`${"a".repeat(63)} bcd`)
  expect(slug).toBe("a".repeat(63))
})

describe("typedSlug", () => {
  it.each([
    // The _ stays, or no second word could be typed.
    ["Meeting ", "meeting_"],
    ["Meeting  Room", "meeting_room"],
    ["Café-bar", "cafe_bar"],
    ["_", ""],
  ])("turns %j into %j while it is typed", (typed, slug) => {
    expect(typedSlug(typed)).toBe(slug)
  })
})
