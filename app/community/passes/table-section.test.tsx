import { beforeEach, describe, expect, it, vi } from "vitest"
import { getListMemberships, getMembershipStats } from "@/lib/service"
import { PassTableSection } from "./table-section"

vi.mock("@/lib/service", () => ({ getListMemberships: vi.fn(), getMembershipStats: vi.fn() }))
vi.mock("@/lib/auth/session", () => ({ getAccessToken: async () => null }))
vi.mock("./pass-table", () => ({ PassTable: () => null }))

const DAYS = { from: "2026-01-01", to: "2026-12-31" }

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(getListMemberships).mockResolvedValue({ results: [], meta: { totalItems: 0 } } as never)
  vi.mocked(getMembershipStats).mockResolvedValue({ total: 0, byStatus: [], byPlan: [], byWeek: [] } as never)
})

describe("the list of day passes", () => {
  it("asks for the days of the link, for the rows and for their totals", async () => {
    const table = await PassTableSection({ searchParams: { ...DAYS, page: "2", name: "ines", status: "ended" } })
    expect(vi.mocked(getListMemberships).mock.calls[0][0]).toMatchObject({ ...DAYS, dayPass: true, q: "ines", status: "ended", offset: 10 })
    expect(vi.mocked(getMembershipStats).mock.calls[0][0]).toMatchObject({ ...DAYS, dayPass: true, q: "ines" })
    expect(table.props.days).toEqual(DAYS)
  })

  it("shows every pass when the days make no sense", async () => {
    const table = await PassTableSection({ searchParams: { from: "2026-12-31", to: "2026-01-01" } })
    for (const load of [getListMemberships, getMembershipStats]) {
      const [query] = vi.mocked(load as typeof getListMemberships).mock.calls[0]
      expect(query.from).toBeUndefined()
      expect(query.to).toBeUndefined()
    }
    expect(table.props.days).toBeNull()
  })
})
