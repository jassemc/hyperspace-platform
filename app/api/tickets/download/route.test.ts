import { beforeEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({ getTicketReport: vi.fn() }))
vi.mock("@/lib/service/api", () => ({ hsService: { api } }))
vi.mock("@/lib/auth/api-auth", () => ({ SessionExpiredError: class extends Error {}, NoRoleError: class extends Error {} }))

import { NoRoleError, SessionExpiredError } from "@/lib/auth/api-auth"
import { GET } from "./route"

const download = (query = "from=2026-12-01&to=2026-12-31") => GET(new Request(`http://app/api/tickets/download?${query}`))
const none = { count: 0, ht: 0, vat: 0, ttc: 0 }

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "warn").mockImplementation(() => {})
})

describe("downloading the tickets of a period", () => {
  it("answers with a file named after its period", async () => {
    api.getTicketReport.mockResolvedValue({
      rows: [], sales: none, deposits: none, replacedByInvoice: none, replacedEarlierInvoice: none,
    })
    const response = await download()
    expect(response.status).toBe(200)
    expect(api.getTicketReport).toHaveBeenCalledWith({ from: "2026-12-01", to: "2026-12-31" })
    expect(response.headers.get("Content-Type")).toBe("text/csv; charset=utf-8")
    expect(response.headers.get("Content-Disposition")).toBe('attachment; filename="tickets-2026-12-01-2026-12-31.csv"')
    expect(response.headers.get("Cache-Control")).toBe("no-store")
  })

  it.each([
    [Object.assign(new Error("refused"), { status: 403 }), 403],
    [new NoRoleError(), 403],
    [new SessionExpiredError(), 401],
    [new Error("no answer"), 502],
  ])("passes on %s, without a file", async (error, status) => {
    api.getTicketReport.mockRejectedValue(error)
    const response = await download()
    expect(response.status).toBe(status)
    expect(response.headers.get("Content-Disposition")).toBeNull()
  })

  it("makes no file of an answer that is not a report", async () => {
    api.getTicketReport.mockResolvedValue({})
    const response = await download()
    expect(response.status).toBe(502)
    expect(response.headers.get("Content-Disposition")).toBeNull()
  })

  it.each(["", "from=2026-12-01", "from=2026-02-30&to=2026-03-31", "from=2026-12-31&to=2026-12-01", "from=x&to=y"])(
    "refuses the dates %j before the API is asked",
    async (query) => {
      const response = await download(query)
      expect(response.status).toBe(400)
      expect(await response.text()).toBe("Choose a first and a last day.")
      expect(api.getTicketReport).not.toHaveBeenCalled()
    },
  )
})
