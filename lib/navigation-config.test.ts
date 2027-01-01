import { describe, expect, it } from "vitest"
import { existsSync } from "node:fs"
import { activeUrl, CATALOG, DOCUMENTS, isOpen, navigation, phoneTabs, roomTypeUrl, roomUrl } from "./navigation-config"

const entries = navigation.flatMap((group) => group.items)

describe("navigation", () => {
  it("lists what the spec names, in order", () => {
    expect(navigation.map((group) => [group.title, group.items.map((item) => item.title)])).toEqual([
      [undefined, ["Today", "Reports"]],
      ["Operations", ["Bookings", "Check-ins", "Opportunities", "People", "Companies", "Memberships", "Day passes"]],
      [
        "Billing",
        ["Invoices & receipts", "Payments", "Charges", "Expenses", "Retenue à la source", "Plans", "Room prices", "Extras", "Discounts & vouchers"],
      ],
      ["Space", ["Rooms and desks"]],
      ["Settings", ["Business", "Location & hours", "Billing", "Catalog"]],
    ])
  })

  // #74 (S-10): twenty entries once pointed at "#". A dead link cannot come back unnoticed.
  it("points every entry at a page that exists", () => {
    const dead = [...entries, ...CATALOG, ...DOCUMENTS, ...phoneTabs].filter((item) => !existsSync(`app${item.url}/page.tsx`))

    expect(dead).toEqual([])
  })
})

describe("admin entries", () => {
  it("leave the invoices and receipts to everyone at the desk", () => {
    expect(entries.find((item) => item.url === activeUrl("/billing/tickets"))).toMatchObject({ title: "Invoices & receipts" })
    expect(entries.find((item) => item.url === activeUrl("/billing/tickets"))?.adminOnly).toBeFalsy()
  })

  it("are the money totals and nothing else", () => {
    expect(entries.filter((item) => item.adminOnly).map((item) => item.title)).toEqual(["Reports", "Retenue à la source"])
  })
})

describe("roomUrl", () => {
  it("opens a room in the list of its type, or among all rooms while that is unknown", () => {
    expect(roomUrl("r1", "hot_desk")).toBe("/space/resources?type=hot_desk&room=r1")
    expect(roomUrl("r1")).toBe("/space/resources?room=r1")
  })
})

describe("activeUrl", () => {
  it("marks a list and the pages under it", () => {
    expect(activeUrl("/community/members")).toBe("/community/members")
    expect(activeUrl("/community/members/42")).toBe("/community/members")
  })

  it("marks the room type whose rooms are listed, and all rooms without one", () => {
    expect(activeUrl("/space/resources", "hot_desk")).toBe("/space/resources?type=hot_desk")
    expect(activeUrl("/space/resources", null)).toBe("/space/resources")
    expect(activeUrl("/billing/resource-rates", "42")).toBe("/billing/resource-rates")
  })

  it("does not take one entry for another that starts with the same letters", () => {
    expect(activeUrl("/community/memberships")).toBe("/community/memberships")
    expect(activeUrl("/space/planning")).toBeUndefined()
  })
})

describe("invoices and receipts", () => {
  it("share one entry, also on the page of either", () => {
    for (const path of ["/billing/invoices", "/billing/tickets", "/billing/invoices/42"]) expect(activeUrl(path)).toBe("/billing/invoices")
  })
})

describe("settings", () => {
  it("mark Catalog on each of its lists, and leave Extras under Billing", () => {
    expect(CATALOG.map(({ url }) => activeUrl(url))).toEqual(CATALOG.map(() => "/settings/resource-types"))
    expect(activeUrl("/settings/billing")).toBe("/settings/billing")
    expect(activeUrl("/settings/extras")).toBe("/settings/extras")
  })
})

describe("isOpen", () => {
  const section = (title: string) => navigation.find((group) => group.title === title)!

  it("starts with the daily work and the section of this page", () => {
    const open = (active: string) => navigation.filter((group) => group.title && isOpen(group, active, {})).map(({ title }) => title)
    expect(open("/today")).toEqual(["Operations"])
    expect(open("/billing/invoices")).toEqual(["Operations", "Billing"])
    expect(open(roomTypeUrl("hot_desk"))).toEqual(["Operations", "Space"])
    expect(open(activeUrl("/settings/amenities")!)).toEqual(["Operations", "Settings"])
  })

  it("follows what was chosen, also for the section of this page", () => {
    expect(isOpen(section("Space"), "/today", { Space: true })).toBe(true)
    expect(isOpen(section("Billing"), "/billing/invoices", { Billing: false })).toBe(false)
  })

  it("never hides the entries above the sections", () => {
    expect(isOpen(navigation[0], undefined, {})).toBe(true)
  })
})
