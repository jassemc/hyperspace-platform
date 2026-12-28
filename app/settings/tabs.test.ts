import { existsSync } from "node:fs"
import { describe, expect, it, vi } from "vitest"
import SettingsPage from "./page"
import { SETTINGS_TABS, tabOf } from "./tabs"

const redirect = vi.hoisted(() => vi.fn())
vi.mock("next/navigation", () => ({ redirect }))

describe("settings tabs", () => {
  it("are the four the owner approved", () => {
    expect(SETTINGS_TABS.map(({ label }) => label)).toEqual(["Business", "Location & hours", "Billing", "Catalog"])
  })

  it("open on Business", () => {
    SettingsPage()
    expect(redirect).toHaveBeenCalledWith("/settings/business")
  })

  it("lead to pages that exist", () => {
    const urls = SETTINGS_TABS.flatMap(({ url, pages = [] }) => [url, ...pages.map((page) => page.url)])
    expect(urls.filter((url) => !existsSync(`app${url}/page.tsx`))).toEqual([])
  })

  it("keep Catalog open on each of its lists", () => {
    for (const url of ["/settings/resource-types", "/settings/amenities", "/settings/plan-categories"]) {
      expect(tabOf(url)?.label).toBe("Catalog")
    }
  })

  it("leave Extras out, which is in the Billing menu", () => {
    expect(tabOf("/settings/extras")).toBeUndefined()
  })
})
