import { beforeEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({ updateBusinessSettings: vi.fn() }))
vi.mock("@/lib/service", () => api)
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

import { revalidateTag } from "next/cache"
import { STATS_CACHE_TAGS } from "@/lib/cache-tags"
import type { BusinessSettingsDto } from "@/lib/service/HsService"
import { updateBusinessSettingsAction } from "./actions"

const before = {
  legalName: "Hyperspace", taxId: "1234567/A/M/000", registrationNumber: "B01", email: "contact@example.com", phone: "71 000 000",
  iban: "TN5910006035183598478831", address: { street: "12 rue des Oliviers", zip: "7000", city: "Bizerte", country: "Tunisie" },
  vatRate: 19, stampDuty: 1, invoicePrefix: "HS",
} as BusinessSettingsDto

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  const all = {
    legalName: "Hyperspace", taxId: "1234567/A/M/000", registrationNumber: "B01", email: "contact@example.com", phone: "71 000 000", iban: "TN59 1000 6035 1835 9847 8831",
    street: "12 rue des Oliviers", zip: "7000", city: "Bizerte", country: "Tunisie",
    vatRate: "19", stampDuty: "1", invoicePrefix: "HS", ...fields,
  }
  for (const [name, value] of Object.entries(all)) data.set(name, value)
  return data
}

beforeEach(() => {
  vi.resetAllMocks()
})

describe("saving the business details", () => {
  it("sends emptied fields as null", async () => {
    const emptied = { legalName: "", taxId: " ", registrationNumber: "", email: "", phone: "", iban: "" }
    expect(await updateBusinessSettingsAction({}, form(emptied), before)).toEqual({ success: true })
    expect(api.updateBusinessSettings.mock.calls[0][0]).toMatchObject({
      legalName: null, taxId: null, registrationNumber: null, email: null, phone: null, iban: null,
    })
  })

  it("sends an address as null only when every part is empty", async () => {
    await updateBusinessSettingsAction({}, form({ street: "", zip: "", city: "", country: "" }), before)
    expect(api.updateBusinessSettings.mock.calls[0][0].address).toBeNull()

    await updateBusinessSettingsAction({}, form({ street: "" }), before)
    expect(api.updateBusinessSettings.mock.calls[1][0].address).toEqual({ street: undefined, zip: "7000", city: "Bizerte", country: "Tunisie" })
  })

  it("sends only what was changed, so another admin's change stays", async () => {
    await updateBusinessSettingsAction({}, form({ phone: "72 111 111" }), before)
    expect(api.updateBusinessSettings).toHaveBeenCalledWith({ phone: "72 111 111" })
  })

  it("sends nothing when nothing was changed", async () => {
    expect(await updateBusinessSettingsAction({}, form({}), before)).toEqual({ success: true })
    expect(api.updateBusinessSettings).not.toHaveBeenCalled()
  })

  it("makes the forms load the new VAT and timbre", async () => {
    await updateBusinessSettingsAction({}, form({ vatRate: "7" }), before)
    expect(revalidateTag).toHaveBeenCalledWith(STATS_CACHE_TAGS.businessSettings)
  })

  it.each([
    [{ iban: "TN59 1000" }, "The IBAN needs TN and 22 digits."],
    [{ iban: "TN5910006035183598478832" }, "Check the IBAN: one of its digits is wrong."],
    [{ invoicePrefix: "H-S" }, "The prefix can only have letters and digits, 10 at most."],
    [{ email: "a@b" }, "Check the email address."],
  ])("refuses %o in plain words", async (fields, error) => {
    expect(await updateBusinessSettingsAction({}, form(fields as Record<string, string>), before)).toEqual({ success: false, error })
    expect(api.updateBusinessSettings).not.toHaveBeenCalled()
  })
})
