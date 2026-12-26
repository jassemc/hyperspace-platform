import { describe, expect, it } from "vitest"
import { bookingListView } from "./list-view"

const now = new Date("2026-12-26T10:00:00.000Z")
const view = (params: Record<string, string>, waiting: number | null = 0) => bookingListView(params, waiting, now)

describe("bookingListView", () => {
  it("opens on the waiting requests when there are any, soonest first", () => {
    expect(view({}, 2)).toEqual({ tab: "pending", status: "pending", sort: "ASC", from: undefined })
  })

  it("opens on what is coming up when nothing waits", () => {
    expect(view({}, 0)).toEqual({
      tab: "upcoming",
      status: "confirmed",
      sort: "ASC",
      from: "2026-12-26T10:00:00.000Z",
    })
  })

  it("opens on the waiting requests when their number is unknown", () => {
    expect(view({}, null).tab).toBe("pending")
  })

  it("follows the tab in the URL", () => {
    expect(view({ status: "cancelled" }, 2)).toEqual({
      tab: "cancelled",
      status: "cancelled",
      sort: "DESC",
      from: undefined,
    })
    expect(view({ status: "all" }, 2)).toMatchObject({ tab: "all", status: undefined, sort: "DESC" })
  })

  it.each(["name", "resourceId", "source", "from", "to", "createdFrom", "createdTo"])(
    "shows every status for an old link that only filters by %s",
    (key) => {
      expect(view({ [key]: "x" }, 2).tab).toBe("all")
    },
  )

  it("does not take a selected booking or a page for a filter", () => {
    expect(view({ booking: "b1", page: "2" }, 2).tab).toBe("pending")
  })

  it("falls back to its own choice for a status it does not know", () => {
    expect(view({ status: "nonsense" }, 2).tab).toBe("pending")
  })

  it("keeps a later start date on the upcoming tab, and never an earlier one", () => {
    expect(view({ status: "upcoming", from: "2027-01-01T00:00:00.000Z" }).from).toBe("2027-01-01T00:00:00.000Z")
    expect(view({ status: "upcoming", from: "2026-01-01T00:00:00.000Z" }).from).toBe("2026-12-26T10:00:00.000Z")
  })

  it("passes the start date through on the other tabs", () => {
    expect(view({ status: "all", from: "2026-01-01T00:00:00.000Z" }).from).toBe("2026-01-01T00:00:00.000Z")
  })
})
