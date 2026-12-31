import { beforeEach, describe, expect, it, vi } from "vitest"
import { revalidatePath } from "next/cache"
import { changeMembershipPrice, previewMembershipPriceChange } from "@/lib/service"
import { changePriceAction, previewPriceChangeAction } from "./actions"
import { PLAN_CHANGE_PROBLEMS } from "./plan-change"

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
    for (const path of ["/billing/charges", "/billing/invoices"]) expect(revalidatePath).toHaveBeenCalledWith(path)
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
