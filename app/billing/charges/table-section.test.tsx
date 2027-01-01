import { expect, it, vi } from "vitest"
import { getChargeCounts, getListCharges } from "@/lib/service"
import { ChargeTableSection } from "./table-section"

vi.mock("@/lib/service", () => ({ getListCharges: vi.fn(), getChargeCounts: vi.fn() }))
vi.mock("./charge-table", () => ({ ChargeTable: () => null }))

it("loads the list once, and the counts under the same filters whatever the tab", async () => {
  vi.mocked(getListCharges).mockResolvedValue({ results: [], meta: { totalItems: 2 } } as never)
  vi.mocked(getChargeCounts).mockResolvedValue({ total: 5, counts: [{ key: "uninvoiced", count: 2 }] } as never)
  const { props } = await ChargeTableSection({ searchParams: { status: "uninvoiced", kind: "one_off", code: "LAUNCH20" } })
  expect(getListCharges).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ uninvoiced: true, kind: "one_off", discountCode: "LAUNCH20" }))
  expect(getChargeCounts).toHaveBeenCalledExactlyOnceWith({ q: undefined, kind: "one_off", discountCode: "LAUNCH20" })
  expect(props.counts).toEqual({ total: 5, uninvoiced: 2 })
})
