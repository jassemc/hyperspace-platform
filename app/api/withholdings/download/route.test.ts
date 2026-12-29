import { beforeEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({ listWithholdings: vi.fn() }))
vi.mock("@/lib/service/api", () => ({ hsService: { api } }))
vi.mock("@/lib/auth/api-auth", () => ({ SessionExpiredError: class extends Error {}, NoRoleError: class extends Error {} }))

import { SessionExpiredError } from "@/lib/auth/api-auth"
import { GET } from "./route"

const download = () => GET(new Request("http://app/api/withholdings/download?from=2026-12-01&to=2026-12-31"))

beforeEach(() => {
  vi.resetAllMocks()
  vi.spyOn(console, "warn").mockImplementation(() => {})
})

describe("downloading the retenues à la source", () => {
  it("answers with a file named after its period", async () => {
    api.listWithholdings.mockResolvedValue({ rows: [], total: 0 })
    const response = await download()
    expect(api.listWithholdings).toHaveBeenCalledWith({ from: "2026-12-01", to: "2026-12-31" })
    expect(response.headers.get("Content-Type")).toBe("text/csv; charset=utf-8")
    expect(response.headers.get("Content-Disposition")).toBe('attachment; filename="retenue-a-la-source-2026-12-01-2026-12-31.csv"')
  })

  it.each([
    [Object.assign(new Error("refused"), { status: 403 }), 403],
    [new SessionExpiredError(), 401],
    [new Error("no answer"), 502],
  ])("passes on %s", async (error, status) => {
    api.listWithholdings.mockRejectedValue(error)
    expect((await download()).status).toBe(status)
  })
})
