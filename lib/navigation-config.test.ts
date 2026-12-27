import { describe, expect, it } from "vitest"
import { existsSync } from "node:fs"
import { activeUrl, navigation, phoneTabs } from "./navigation-config"

const entries = navigation.flatMap((group) => group.items)

describe("navigation", () => {
  it("lists what the spec names, in order", () => {
    expect(navigation.map((group) => [group.title, group.items.map((item) => item.title)])).toEqual([
      [undefined, ["Today", "Bookings", "Check-ins", "Opportunities"]],
      ["People", ["Members", "Companies", "Memberships"]],
      ["Money", ["Invoices", "Charges", "Credits", "Reports"]],
      [
        "Set up",
        [
          "Rooms and desks",
          "Room types",
          "Room prices",
          "Plans",
          "Plan categories",
          "Extras",
          "Amenities",
          "Discounts",
          "Location",
        ],
      ],
    ])
  })

  // #74 (S-10): twenty entries once pointed at "#". A dead link cannot come back unnoticed.
  it("points every entry at a page that exists", () => {
    const dead = [...entries, ...phoneTabs].filter((item) => !existsSync(`app${item.url}/page.tsx`))

    expect(dead).toEqual([])
  })
})

describe("admin entries", () => {
  it("are Reports and nothing else", () => {
    expect(entries.filter((item) => item.adminOnly).map((item) => item.title)).toEqual(["Reports"])
  })
})

describe("activeUrl", () => {
  it("marks a list and the pages under it", () => {
    expect(activeUrl("/community/members")).toBe("/community/members")
    expect(activeUrl("/community/members/42")).toBe("/community/members")
  })

  it("does not take one entry for another that starts with the same letters", () => {
    expect(activeUrl("/community/memberships")).toBe("/community/memberships")
    expect(activeUrl("/space/planning")).toBeUndefined()
  })
})
