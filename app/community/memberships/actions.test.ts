import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { revalidatePath, revalidateTag } from "next/cache"
import { changeMembershipPlan, createInvoice, createMembership, createTicket, getListCharges, quoteMembership, recordPayment, updateMembership } from "@/lib/service"
import { changePlanAction, createMembershipAction, quoteMembershipAction, updateMembershipAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({
  changeMembershipPlan: vi.fn(),
  createInvoice: vi.fn(),
  createMembership: vi.fn(),
  createTicket: vi.fn(),
  getListCharges: vi.fn(),
  quoteMembership: vi.fn(),
  recordPayment: vi.fn(),
  updateMembership: vi.fn(),
}))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ planId: "p-1", startsAt: "2027-02-01", ...fields })) data.set(name, value)
  return data
}
const PERSON = { memberId: "m-1" }
const SEAT = { memberId: "m-1", companyId: "co-1" }

describe("createMembershipAction", () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(createMembership).mockResolvedValue({ id: "ms-1" } as never)
    vi.mocked(getListCharges).mockResolvedValue({ results: [{ id: "c-1" }, { id: "c-2" }] } as never)
    vi.mocked(createInvoice).mockResolvedValue({ id: "i-1", totalTtc: 239 } as never)
  })

  const nothingBilled = () => {
    expect(createInvoice).not.toHaveBeenCalled()
    expect(createTicket).not.toHaveBeenCalled()
    expect(recordPayment).not.toHaveBeenCalled()
  }

  it.each<Record<string, string>>([{ document: "later" }, {}, { document: "receipt", method: "cash" }])("bills nothing for %o", async (fields) => {
    expect(await createMembershipAction({}, form({ ...PERSON, ...fields }))).toEqual({ success: true })
    expect(createMembership).toHaveBeenCalledExactlyOnceWith({
      memberId: "m-1",
      billTo: "member",
      planId: "p-1",
      startsAt: "2027-02-01",
      extraIds: [],
      discounts: [],
      wonOpportunityIds: [],
    })
    nothingBilled()
  })

  it("bills the charges of the new membership on a ticket", async () => {
    expect(await createMembershipAction({}, form({ ...PERSON, document: "ticket", method: "card", reference: "R-1" }))).toEqual({ success: true })
    expect(getListCharges).toHaveBeenCalledWith(expect.objectContaining({ membershipId: "ms-1", uninvoiced: true }))
    expect(createTicket).toHaveBeenCalledExactlyOnceWith({ memberId: "m-1", chargeIds: ["c-1", "c-2"], method: "card", reference: "R-1" })
    expect(createInvoice).not.toHaveBeenCalled()
  })

  it("shows the new document in the billing lists", async () => {
    await createMembershipAction({}, form({ ...PERSON, document: "ticket", method: "cash" }))
    expect(revalidatePath).toHaveBeenCalledWith("/billing/invoices")
    expect(revalidateTag).toHaveBeenCalledWith("stats:payments")
  })

  it("leaves an invoice open when it is not paid yet", async () => {
    expect(await createMembershipAction({}, form({ ...PERSON, document: "invoice", method: "" }))).toEqual({ success: true })
    expect(createInvoice).toHaveBeenCalledExactlyOnceWith({ memberId: "m-1", chargeIds: ["c-1", "c-2"] })
    expect(recordPayment).not.toHaveBeenCalled()
  })

  it("bills the company that pays for a seat, not the person", async () => {
    await createMembershipAction({}, form({ ...SEAT, billTo: "company", document: "invoice", method: "virement" }))
    expect(createInvoice).toHaveBeenCalledExactlyOnceWith({ companyId: "co-1", chargeIds: ["c-1", "c-2"] })
    expect(recordPayment).toHaveBeenCalledTimes(1)
  })

  it("gives the person who pays for a company seat a ticket", async () => {
    await createMembershipAction({}, form({ ...SEAT, billTo: "member", document: "ticket", method: "cash" }))
    expect(createTicket).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ memberId: "m-1" }))
  })

  it.each([
    ["buys", { companyId: "co-1" }],
    ["pays for a seat", { ...SEAT, billTo: "company" }],
  ])("gives a company that %s a ticket", async (_, fields) => {
    await createMembershipAction({}, form({ ...(fields as Record<string, string>), document: "ticket", method: "cash" }))
    expect(createTicket).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ companyId: "co-1", memberId: undefined }))
    expect(createInvoice).not.toHaveBeenCalled()
  })

  it.each([
    ["nobody said how it is paid", { ...PERSON, method: "" }, "Choose how it is paid."],
    ["tax is withheld", { ...PERSON, method: "withholding" }, "Choose how it is paid."],
  ])("creates nothing on a ticket when %s", async (_, fields, error) => {
    expect(await createMembershipAction({}, form({ ...(fields as Record<string, string>), document: "ticket" }))).toEqual({ success: false, error })
    expect(createMembership).not.toHaveBeenCalled()
  })

  it("says the membership is made and names what is left when the billing failed", async () => {
    vi.mocked(createTicket).mockRejectedValue(new HttpError("x", 422, { type: "x", detail: "Not possible." }))
    expect(await createMembershipAction({}, form({ ...PERSON, document: "ticket", method: "cash" }))).toEqual({
      success: false,
      made: { memberId: "m-1", unfinished: [{ step: "ticket", reason: "Not possible." }] },
    })
    expect(revalidatePath).toHaveBeenCalledWith("/community/memberships")
  })

  it("names the company when it pays, as its page has what is left", async () => {
    vi.mocked(createInvoice).mockRejectedValue(new HttpError("x", 422, { type: "x", detail: "Not possible." }))
    const { made } = await createMembershipAction({}, form({ ...SEAT, billTo: "company", document: "invoice", method: "cash" }))
    expect(made).toMatchObject({ companyId: "co-1", unfinished: [{ step: "invoice" }] })
    expect(made?.memberId).toBeUndefined()
  })

  it.each([new Error("timeout"), new HttpError("x", 502, { type: "x", detail: "x" })])("says to look first when no clear answer came back: %s", async (error) => {
    vi.mocked(createMembership).mockRejectedValue(error)
    const state = await createMembershipAction({}, form({ ...PERSON, document: "ticket", method: "cash" }))
    expect(state).toMatchObject({
      success: false,
      error: "No clear answer came back, so the membership may or may not be made. Look at the customer’s page before you try again.",
    })
    nothingBilled()
  })

  it("bills nothing when the membership was refused", async () => {
    vi.mocked(createMembership).mockRejectedValue(new HttpError("x", 422, { type: "plan_archived", detail: "x" }))
    const state = await createMembershipAction({}, form({ ...PERSON, document: "ticket", method: "cash" }))
    expect(state).toMatchObject({ success: false, problemType: "plan_archived" })
    expect(state.made).toBeUndefined()
    nothingBilled()
  })
})

describe("discounts", () => {
  const discounts = [{ discountId: "d-1", lastDay: "2027-09-30" }, { discountId: "d-2" }]
  const refused = (type: string, detail: string, status = 422) => new HttpError("x", status, { type, detail })

  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(createMembership).mockResolvedValue({ id: "ms-1" } as never)
  })

  it("are sent as a list with a sale, and never one alone", async () => {
    await createMembershipAction({}, form({ ...PERSON, discounts: JSON.stringify(discounts) }))
    const sent = vi.mocked(createMembership).mock.calls[0][0]
    expect(sent.discounts).toEqual(discounts)
    expect(sent).not.toHaveProperty("discountId")
  })

  it("sell nothing when the list cannot be read", async () => {
    expect(await createMembershipAction({}, form({ ...PERSON, discounts: "[{" }))).toMatchObject({
      success: false,
      error: "The discounts could not be read. Close the form and open it again.",
    })
    expect(createMembership).not.toHaveBeenCalled()
  })

  it("are refused in plain words by a sale, its price and a change of plan", async () => {
    const twice = refused("discount_already_given", 'Discount "STUDENT" is on this membership already')
    vi.mocked(createMembership).mockRejectedValue(twice)
    vi.mocked(quoteMembership).mockRejectedValue(twice)
    vi.mocked(changeMembershipPlan).mockRejectedValue(twice)
    const error = "STUDENT is on this membership already."
    expect(await createMembershipAction({}, form(PERSON))).toMatchObject({ error })
    expect(await quoteMembershipAction({ planId: "p-1" })).toEqual({ error })
    expect(await changePlanAction("ms-1", { planId: "p-1", startsFrom: "now" })).toMatchObject({ error })
  })

  it("ask to reload when the old field no longer says enough", async () => {
    vi.mocked(updateMembership).mockRejectedValue(refused("membership_has_several_discounts", "x", 409))
    expect(await updateMembershipAction({}, form({ id: "ms-1", discountId: "d-1" }))).toMatchObject({
      error: "This membership has several discounts. Reload the page and try again.",
    })
  })
})
