import type { ReactNode } from "react"
import { text } from "node:stream/consumers"
import { prerenderToNodeStream } from "react-dom/static"
import { beforeEach, expect, it, vi } from "vitest"
import type { BookingDto, WaitingDto } from "@/lib/service/HsService"
import { AlsoWaiting } from "./also-waiting"
import { loadRequests, loadWaiting } from "./today-data"

vi.mock("./today-data", () => ({
  loadDay: async () => ({ date: "2026-12-29", timeZone: "Africa/Tunis" }),
  loadRequests: vi.fn(),
  loadWaiting: vi.fn(),
}))
vi.mock("./waiting-actions", () => ({ CreateInvoice: () => null, MarkContacted: () => null, RecordPayment: () => null, Renew: () => null }))
vi.mock("./answer-booking", () => ({
  BookingAnswers: ({ children }: { children: ReactNode }) => children,
  RequestName: ({ booking }: { booking: BookingDto }) => booking.member?.fullName,
  AnswerRequest: () => "Confirm",
}))

const NONE = { total: 0, rows: [] }
const waiting = {
  newOpportunities: NONE, followUp: NONE, readyToInvoice: { total: 1, rows: [{ id: "c", kind: "member", name: "Sami", count: 1, totalHt: 40 }] },
  invoicesToIssue: NONE, overdueInvoices: NONE, toRenew: NONE, startingThisWeek: NONE, endingSoon: NONE,
} as unknown as WaitingDto
const request = (id: string, startsAt: string, over: object = {}) =>
  ({
    id, startsAt, endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(), status: "pending",
    updatedAt: "2026-12-29T08:00:00Z", member: { fullName: `Person ${id}` }, resource: { name: "Studio" }, ...over,
  }) as unknown as BookingDto

/** The words of each row, and of what surrounds them. */
const open = async () => {
  const { prelude } = await prerenderToNodeStream(<AlsoWaiting />)
  const markup = await text(prelude)
  const words = (part: string) => part.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
  return { markup, rows: [...markup.matchAll(/<li.*?<\/li>/g)].map(([row]) => words(row)), all: words(markup) }
}

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse("2026-12-29T09:00:00Z"), toFake: ["Date"] })
  vi.mocked(loadWaiting).mockResolvedValue(waiting)
  vi.mocked(loadRequests).mockResolvedValue([])
})

it("lists the booking requests first, the soonest on top", async () => {
  vi.mocked(loadRequests).mockResolvedValue([request("B", "2026-12-30T10:00:00Z"), request("A", "2026-12-29T13:00:00Z")])
  const { rows, all } = await open()
  expect(rows[0]).toMatch(/Person A Studio · Today, 14:00 to 15:00 Confirm/)
  expect(rows[1]).toContain("Person B Studio · Tomorrow, 11:00 to 12:00")
  expect(rows).toHaveLength(3)
  expect(all).toMatch(/Bookings 2 Ready to invoice 1/)
  expect(all).not.toContain("All ")
})

it("says what is wrong with a request", async () => {
  vi.mocked(loadRequests).mockResolvedValue([
    request("late", "2026-12-29T08:00:00Z"),
    request("old", "2026-12-30T08:00:00Z", { updatedAt: "2026-12-25T08:00:00Z" }),
  ])
  const { rows } = await open()
  expect(rows[0]).toContain("start time has passed")
  expect(rows[1]).toContain("no longer holds the time")
})

it("lists five of a kind and leads to the others", async () => {
  vi.mocked(loadRequests).mockResolvedValue(Array.from({ length: 7 }, (_, i) => request(`${i}`, `2026-12-30T1${i}:00:00Z`)))
  const charges = Array.from({ length: 6 }, (_, i) => ({ id: `${i}`, kind: "member", name: `Customer ${i}`, count: 1, totalHt: 40 }))
  vi.mocked(loadWaiting).mockResolvedValue({ ...waiting, readyToInvoice: { total: 6, rows: charges } } as unknown as WaitingDto)
  const { markup, rows } = await open()
  expect(rows.filter((row) => row.includes("Studio"))).toHaveLength(5)
  expect(rows.filter((row) => row.includes("Customer"))).toHaveLength(5)
  expect(markup).toMatch(/aria-label="See more \(7\): Bookings"[^>]*href="\/booking\/bookings\?status=pending"/)
})

it("leaves out the kinds with nothing, the bookings too", async () => {
  const { rows, all } = await open()
  expect(all).toContain("Ready to invoice 1")
  expect(all).not.toMatch(/Bookings|Overdue|Nothing else/)
  expect(rows).toHaveLength(1)
})

it("says so when nothing waits at all", async () => {
  vi.mocked(loadWaiting).mockResolvedValue({ ...waiting, readyToInvoice: NONE } as unknown as WaitingDto)
  expect((await open()).all).toContain("Nothing else is waiting for you.")
})

it("says when the requests could not be loaded", async () => {
  vi.mocked(loadRequests).mockResolvedValue(null)
  const { all } = await open()
  expect(all).toContain("Could not load the booking requests.")
  expect(all).toContain("Sami")
})
