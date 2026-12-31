import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { DOCUMENTS } from "@/lib/navigation-config"
import { PageTabs } from "./page-tabs"

const at = vi.hoisted(() => ({ path: "" }))
vi.mock("next/navigation", () => ({ usePathname: () => at.path }))

const draw = () => renderToStaticMarkup(<PageTabs label="Invoices and receipts" pages={DOCUMENTS} />)

describe("PageTabs", () => {
  beforeEach(() => void (at.path = "/billing/tickets"))

  it("links to each list and marks the open one", () => {
    const html = draw()
    expect(html).toContain('href="/billing/invoices"')
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*href="\/billing\/tickets"[^>]*>Receipts<\/a>|<a[^>]*href="\/billing\/tickets"[^>]*aria-current="page"[^>]*>Receipts<\/a>/)
    expect(html.match(/aria-current/g)).toHaveLength(1)
  })

  it.each(["/billing/invoices/i-1", "/billing/payments"])("shows nothing on %s", (path) => {
    at.path = path
    expect(draw()).toBe("")
  })
})
