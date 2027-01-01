import { text } from "node:stream/consumers"
import { prerenderToNodeStream } from "react-dom/static"
import { beforeEach, expect, it, vi } from "vitest"
import { dailyReceived, dailySpent, invoiceStats } from "@/lib/cached-stats"
import { Money } from "./money"

vi.mock("@/lib/auth/role", () => ({ isAdmin: async () => true }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))
vi.mock("@/lib/cached-stats", () => ({
  chargeStats: async () => ({ uninvoicedTtc: 142.799 }),
  dailyReceived: vi.fn(),
  dailySpent: vi.fn(),
  expenseStats: async () => ({ spent: 40 }),
  invoiceStats: vi.fn(),
  paymentStats: async () => ({ receivedTtc: 70 }),
}))

beforeEach(() => {
  vi.mocked(dailyReceived).mockResolvedValue([0, 50, 20])
  vi.mocked(dailySpent).mockResolvedValue([0, 0, 40])
  vi.mocked(invoiceStats).mockResolvedValue({ outstandingTtc: 300, overdueTtc: 100, overdueCount: 2 } as never)
})

const tiles = async () => {
  const { prelude } = await prerenderToNodeStream(<Money />)
  const markup = await text(prelude)
  const names = ["Received", "To collect", "Ready to invoice", "Spent"]
  const starts = names.map((name) => markup.indexOf(name))
  return Object.fromEntries(names.map((name, i) => [name, markup.slice(starts[i], starts[i + 1])]))
}

it("draws how each amount moves, and only writes the one without a trend", async () => {
  const all = await tiles()
  for (const name of ["Received", "To collect", "Spent"]) expect(all[name]).toContain('data-slot="spark"')
  expect(all["Ready to invoice"]).toContain(">142.8")
  expect(all["Ready to invoice"]).not.toMatch(/data-slot="spark"|Not billed yet/)
})

it("shows in red the part to collect that is late, and nothing when none is", async () => {
  expect((await tiles())["To collect"]).toContain("bg-destructive")
  vi.mocked(invoiceStats).mockResolvedValue({ outstandingTtc: 300, overdueTtc: 0, overdueCount: 0 } as never)
  expect((await tiles())["To collect"]).not.toMatch(/bg-destructive|overdue/)
})

it("keeps the amounts when the days could not be loaded", async () => {
  vi.mocked(dailyReceived).mockResolvedValue(null)
  vi.mocked(dailySpent).mockResolvedValue(null)
  const all = await tiles()
  for (const name of ["Received", "Spent"]) expect(all[name]).not.toContain('data-slot="spark"')
})
