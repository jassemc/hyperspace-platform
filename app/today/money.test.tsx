import { text } from "node:stream/consumers"
import { prerenderToNodeStream } from "react-dom/static"
import { expect, it, vi } from "vitest"
import { Money } from "./money"

vi.mock("@/lib/auth/role", () => ({ isAdmin: async () => true }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))
vi.mock("@/lib/cached-stats", () => ({
  chargeStats: async () => ({ uninvoicedHt: 120 }),
  expenseStats: async () => null,
  invoiceStats: async () => null,
  paymentStats: async () => null,
}))

it("calls what waits not billed, since a ticket bills it as well as an invoice", async () => {
  const { prelude } = await prerenderToNodeStream(<Money />)
  const markup = await text(prelude)
  const tile = markup.slice(markup.indexOf("Ready to invoice"), markup.indexOf("Spent"))
  expect(tile).toContain(">120")
  expect(tile).toContain("<p>Not billed yet</p>")
})
