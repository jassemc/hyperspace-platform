import { expect, it, vi } from "vitest"
import { getBookingCounts, getListBookings } from "@/lib/service"
import { BookingTableSection } from "./table-section"

vi.mock("@/lib/service", () => ({ getListBookings: vi.fn(), getBookingCounts: vi.fn() }))
vi.mock("@/components/shell/counts", () => ({ pendingBookings: async () => 1 }))
vi.mock("@/lib/room-names", () => ({ roomNames: async () => [] }))
vi.mock("@/lib/locations", () => ({ primaryTimeZone: async () => "Africa/Tunis" }))
vi.mock("./booking-table", () => ({ BookingTable: () => null }))

it.each(["upcoming", "pending", "all"])("loads the list once and every number in one call (tab %s)", async (status) => {
  const counts = { total: 7, counts: [{ key: "pending", count: 1 }, { key: "upcoming", count: 3 }] }
  vi.mocked(getListBookings).mockReset().mockResolvedValue({ results: [], meta: { totalItems: 3 } } as never)
  vi.mocked(getBookingCounts).mockReset().mockResolvedValue(counts as never)
  const from = "2030-01-01T00:00:00Z"
  const { props } = await BookingTableSection({ searchParams: { status, from, source: "public" } })
  expect(getListBookings).toHaveBeenCalledTimes(1)
  // The dates in the URL, not the ones the tab adds.
  expect(getBookingCounts).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ from, source: "public" }))
  expect(props.counts).toBe(counts)
})
