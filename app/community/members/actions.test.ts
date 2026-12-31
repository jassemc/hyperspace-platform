import { beforeEach, expect, it, vi } from "vitest"
import { createMember, updateMember, updateMemberCompany } from "@/lib/service"
import { createMemberAction, updateMemberAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ createMember: vi.fn(), updateMember: vi.fn(), updateMemberCompany: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ fullName: "Leila", phone: "", email: "", ...fields })) data.set(name, value)
  return data
}

beforeEach(() => vi.clearAllMocks())

it("does not add a person nobody can reach", async () => {
  expect(await createMemberAction({}, form({}))).toEqual({ success: false, error: "Enter a phone number or an email for Leila." })
  expect(createMember).not.toHaveBeenCalled()
})

it("adds one with only an email or only a phone number", async () => {
  expect(await createMemberAction({}, form({ email: "leila@example.test" }))).toEqual({ success: true })
  expect(await createMemberAction({}, form({ phone: "22 123 456" }))).toEqual({ success: true })
  expect(createMember).toHaveBeenCalledTimes(2)
})

const noBilling = { billingName: "", taxId: "", street: "", zip: "", city: "", state: "", country: "" }

it("sends what is filled in of the billing details, and nothing for none", async () => {
  await createMemberAction({}, form({ phone: "22", ...noBilling, billingName: " Leila Consulting ", taxId: "1234567/A", city: "Tunis" }))
  await createMemberAction({}, form({ phone: "22", ...noBilling }))
  const [[full], [bare]] = vi.mocked(createMember).mock.calls
  expect(full).toMatchObject({ billingName: "Leila Consulting", taxId: "1234567/A", billingAddress: { city: "Tunis" } })
  expect([bare.billingName, bare.taxId, bare.billingAddress]).toEqual([null, null, null])
})

it("clears billing details that are emptied on an edit", async () => {
  await updateMemberAction({}, form({ id: "m-1", phone: "22", ...noBilling }))
  expect(updateMember).toHaveBeenCalledWith("m-1", expect.objectContaining({ billingName: null, taxId: null, billingAddress: null }))
  expect(updateMemberCompany).not.toHaveBeenCalled()
})

it("moves the person to the company before giving them its invoices", async () => {
  expect(await updateMemberAction({}, form({ id: "m-1", phone: "22", companyId: "c-1", previousCompanyId: "", isBillingPerson: "on" }))).toEqual({ success: true })
  expect(updateMemberCompany).toHaveBeenCalledWith("m-1", { companyId: "c-1" })
  expect(vi.mocked(updateMemberCompany).mock.invocationCallOrder[0]).toBeLessThan(vi.mocked(updateMember).mock.invocationCallOrder[0])
})
