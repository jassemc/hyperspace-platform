import { beforeEach, describe, expect, it, vi } from "vitest"

const api = vi.hoisted(() => ({ updateBusinessSettings: vi.fn() }))
vi.mock("@/lib/service", () => api)
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

import { updateBusinessSettingsAction } from "./actions"

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  const all = {
    legalName: "Hyperspace", taxId: "1234567/A/M/000", registrationNumber: "B01", email: "contact@example.com", phone: "71 000 000", iban: "TN59",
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
    expect(await updateBusinessSettingsAction({}, form(emptied))).toEqual({ success: true })
    expect(api.updateBusinessSettings.mock.calls[0][0]).toMatchObject({
      legalName: null, taxId: null, registrationNumber: null, email: null, phone: null, iban: null,
    })
  })

  it("sends an address as null only when every part is empty", async () => {
    await updateBusinessSettingsAction({}, form({ street: "", zip: "", city: "", country: "" }))
    expect(api.updateBusinessSettings.mock.calls[0][0].address).toBeNull()

    await updateBusinessSettingsAction({}, form({ street: "" }))
    expect(api.updateBusinessSettings.mock.calls[1][0].address).toEqual({ street: undefined, zip: "7000", city: "Bizerte", country: "Tunisie" })
  })
})
