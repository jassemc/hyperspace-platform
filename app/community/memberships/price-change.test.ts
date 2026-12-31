import { beforeEach, describe, expect, it, vi } from "vitest"
import { revalidatePath } from "next/cache"
import { changeMembershipPrice, previewMembershipPriceChange } from "@/lib/service"
import { changePriceAction, previewPriceChangeAction } from "./actions"
import type { MembershipDto } from "@/lib/service/HsService"
import { keptAfterDrop, PLAN_CHANGE_PROBLEMS, priceChangeBlocker } from "./plan-change"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ changeMembershipPrice: vi.fn(), previewMembershipPriceChange: vi.fn() }))

const terms = { priceHt: 250, startsFrom: "now" as const }
const change = { planName: "Full time", totalHt: 50 }

beforeEach(() => vi.resetAllMocks())

describe("changePriceAction", () => {
  it("saves the price and shows it on the membership and in Billing", async () => {
    vi.mocked(changeMembershipPrice).mockResolvedValue(change as never)

    expect(await changePriceAction("ms-1", terms)).toEqual({ success: true, change })
    expect(changeMembershipPrice).toHaveBeenCalledExactlyOnceWith("ms-1", terms)
    for (const path of ["/today", "/community/memberships", "/billing/charges", "/billing/invoices"]) {
      expect(revalidatePath).toHaveBeenCalledWith(path)
    }
    expect(revalidatePath).toHaveBeenCalledWith("/community/memberships/[id]", "page")
  })
})

describe("previewPriceChangeAction", () => {
  it("saves nothing", async () => {
    vi.mocked(previewMembershipPriceChange).mockResolvedValue(change as never)

    expect(await previewPriceChangeAction("ms-1", terms)).toEqual({ success: true, change })
    expect(changeMembershipPrice).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})

it("has words for what the API refuses", () => {
  expect(PLAN_CHANGE_PROBLEMS.price_unchanged).toBe("This is the price they pay already.")
  expect(PLAN_CHANGE_PROBLEMS.plan_change_planned).toBe("A move to another plan is planned. Drop it first.")
})

const membership = (plannedChange: object | null) =>
  ({ planSnapshot: { plan: { priceHt: 200 } }, plannedChange }) as unknown as MembershipDto
const price = membership({ planName: "Flex", priceOnly: true })
const move = membership({ planName: "Full time", priceOnly: false })

describe("priceChangeBlocker", () => {
  it("asks to drop a planned move first, whatever the price", () => {
    expect(priceChangeBlocker(move, 250)).toBe("A move to Full time is planned. Drop it first.")
    expect(priceChangeBlocker(move, undefined)).toBe("A move to Full time is planned. Drop it first.")
  })

  it("says how to stay on the price of now while another one waits", () => {
    expect(priceChangeBlocker(price, 200)).toBe("This is the price they pay already. To keep it, drop the planned change.")
  })

  it("lets any other price through, and leaves the rest to the API", () => {
    expect(priceChangeBlocker(price, 260)).toBeNull()
    expect(priceChangeBlocker(membership(null), 200)).toBeNull()
  })
})

it("says what stays once a planned change is dropped", () => {
  expect(keptAfterDrop(price)).toBe("keeps its price")
  expect(keptAfterDrop(move)).toBe("keeps its plan")
})
