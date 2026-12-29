import { beforeEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({ updateBusinessSettings: vi.fn() }))
vi.mock("@/lib/service", () => api)
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

import { revalidatePath, revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { updateBillingAction } from "./actions"

const before = {
  legalName: "Hyperspace", phone: "71 000 000", address: { city: "Bizerte" },
  vatRate: 19, stampDuty: 1, invoicePrefix: "HS", paymentDays: 0,
} as BusinessSettingsDto

const save = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ vatRate: "19", stampDuty: "1", invoicePrefix: "HS", paymentDays: "0", ...fields })) data.set(name, value)
  return updateBillingAction({}, data, before)
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("saving the billing settings", () => {
  it("sends only what was changed, and never the business details", async () => {
    expect(await save({ paymentDays: "30" })).toEqual({ success: true })
    expect(api.updateBusinessSettings).toHaveBeenCalledExactlyOnceWith({ paymentDays: 30 })
  })

  it("sends nothing when nothing was changed", async () => {
    expect(await save({ invoicePrefix: "hs" })).toEqual({ success: true })
    expect(api.updateBusinessSettings).not.toHaveBeenCalled()
  })

  it("makes the forms and both tabs load what was saved", async () => {
    await save({ vatRate: "7" })
    expect(revalidateTag).toHaveBeenCalledWith(STATS_CACHE_TAGS.businessSettings)
    expect(vi.mocked(revalidatePath).mock.calls).toEqual([["/settings/business"], ["/settings/billing"]])
  })

  it.each([
    [{ paymentDays: "" }, "Enter the days to pay, or 0 for the same day."],
    [{ paymentDays: "366" }, "The days to pay are a whole number from 0 to 365."],
    [{ paymentDays: "1.5" }, "The days to pay are a whole number from 0 to 365."],
    [{ paymentDays: "-1" }, "The days to pay are a whole number from 0 to 365."],
    [{ stampDuty: "" }, "Enter the stamp duty, or 0 for none."],
    [{ invoicePrefix: "H-S" }, "The prefix can only have letters and digits, 10 at most."],
  ])("refuses %o in plain words", async (fields, error) => {
    expect(await save(fields as Record<string, string>)).toEqual({ success: false, error })
    expect(api.updateBusinessSettings).not.toHaveBeenCalled()
  })
})
