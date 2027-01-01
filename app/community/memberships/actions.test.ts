import { beforeEach, describe, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { revalidatePath, revalidateTag } from "next/cache"
import { addMembershipDiscount, changeMembershipPlan, changeMembershipPrice, createInvoice, createMember, createMembership, createTicket, getListCharges, previewMembershipDiscount, quoteMembership, recordPayment, removeMembershipDiscount, updateMembership } from "@/lib/service"
import { addDiscountAction, changePlanAction, changePriceAction, createMembershipAction, previewDiscountAction, quoteMembershipAction, removeDiscountAction, updateMembershipAction } from "./actions"

vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({
  addMembershipDiscount: vi.fn(),
  changeMembershipPlan: vi.fn(),
  changeMembershipPrice: vi.fn(),
  createInvoice: vi.fn(),
  createMember: vi.fn(),
  createMembership: vi.fn(),
  createTicket: vi.fn(),
  getListCharges: vi.fn(),
  previewMembershipDiscount: vi.fn(),
  quoteMembership: vi.fn(),
  recordPayment: vi.fn(),
  removeMembershipDiscount: vi.fn(),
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

  describe("for someone not on record yet", () => {
    const NEW = { newPersonName: "Amira", newPersonPhone: "20123456" }
    beforeEach(() => {
      vi.mocked(createMember).mockResolvedValue({ id: "m-9" } as never)
    })

    it("adds them, then sells to them", async () => {
      expect(await createMembershipAction({}, form(NEW))).toEqual({ success: true })
      expect(createMember).toHaveBeenCalledWith({ fullName: "Amira", phone: "20123456", email: undefined })
      expect(createMembership).toHaveBeenCalledWith(expect.objectContaining({ memberId: "m-9", billTo: "member" }))
    })

    it("does not add them twice when the sale is refused and tried again", async () => {
      vi.mocked(createMembership).mockRejectedValueOnce(new Error("no"))
      const first = await createMembershipAction({}, form(NEW))
      expect(first.added?.memberId).toBe("m-9")
      expect((await createMembershipAction(first, form({ ...NEW, planId: "" }))).added?.memberId).toBe("m-9")
      expect(await createMembershipAction(first, form(NEW))).toEqual({ success: true })
      expect(createMember).toHaveBeenCalledTimes(1)
    })

    it.each<Record<string, string>>([{ planId: "" }, { startsAt: "" }, { document: "ticket" }])("adds nobody while the form lacks something: %o", async (gap) => {
      expect((await createMembershipAction({}, form({ ...NEW, ...gap }))).success).toBe(false)
      expect(createMember).not.toHaveBeenCalled()
    })
  })

  it.each([["true", true], ["false", false]])("sends automatic renewal %s as chosen", async (autoRenew, sent) => {
    await createMembershipAction({}, form({ ...PERSON, autoRenew }))
    expect(vi.mocked(createMembership).mock.calls[0][0].autoRenew).toBe(sent)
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

describe("updateMembershipAction", () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it.each<[Record<string, string>, boolean | undefined]>([
    [{ autoRenew: "false" }, false],
    [{ autoRenew: "true" }, true],
    [{ name: "Office 3" }, undefined],
  ])("sends the automatic renewal of %o, or nothing about it", async (fields, sent) => {
    expect(await updateMembershipAction({}, form({ id: "ms-1", ...fields }))).toEqual({ success: true })
    const [id, body] = vi.mocked(updateMembership).mock.calls[0]
    expect(id).toBe("ms-1")
    expect(body.autoRenew).toBe(sent)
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
    expect(await quoteMembershipAction({ planId: "p-1" })).toEqual({ error, problemType: "discount_already_given" })
    expect(await changePlanAction("ms-1", { planId: "p-1", startsFrom: "now" })).toMatchObject({ error })
  })

  it.each([
    ["discount_not_found", 'Discount with id "0b1c" not found', "A chosen discount no longer exists. Close the form and open it again."],
    ["membership_discount_not_found", 'Discount "0b1c" not found on membership "ms-1"', "A discount is no longer on this membership. Reload the page."],
  ])("are never named by an id after %s in a sale or a change of plan", async (type, detail, error) => {
    const gone = refused(type, detail, 404)
    vi.mocked(createMembership).mockRejectedValue(gone)
    vi.mocked(quoteMembership).mockRejectedValue(gone)
    vi.mocked(changeMembershipPlan).mockRejectedValue(gone)
    expect(await createMembershipAction({}, form(PERSON))).toMatchObject({ error })
    expect(await quoteMembershipAction({ planId: "p-1" })).toEqual({ error, problemType: type })
    expect(await changePlanAction("ms-1", { planId: "p-1", startsFrom: "now" })).toMatchObject({ error })
  })

  it.each([new Error("timeout"), new HttpError("x", 502, { type: "x", detail: "x" })])("may be given by a change of plan or price without a clear answer: %s", async (failure) => {
    vi.mocked(changeMembershipPlan).mockRejectedValue(failure)
    vi.mocked(changeMembershipPrice).mockRejectedValue(failure)
    const error = "No clear answer came back, so the change may or may not be saved. Reload the page before you try again."
    expect(await changePlanAction("ms-1", { planId: "p-1", startsFrom: "now" })).toMatchObject({ success: false, error })
    expect(await changePriceAction("ms-1", { priceHt: 10, startsFrom: "now" })).toMatchObject({ success: false, error })
  })

  it("may be saved already when their voucher is used at the second try", async () => {
    const used = refused("voucher_used", "Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership", 409)
    vi.mocked(createMembership).mockRejectedValueOnce(new Error("timeout")).mockRejectedValue(used)
    const first = await createMembershipAction({}, form(PERSON))
    expect(await createMembershipAction(first, form(PERSON))).toMatchObject({ error: "This voucher was just used, so the sale may be saved already. Look at the person’s page first." })
    expect(await createMembershipAction({}, form(PERSON))).toMatchObject({ error: "Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership." })
  })

  it("stay as they are when the membership is edited", async () => {
    await updateMembershipAction({}, form({ id: "ms-1", discountId: "d-1", name: "Desk" }))
    expect(vi.mocked(updateMembership).mock.calls[0][1]).not.toHaveProperty("discountId")
  })

  it("are added to a membership, which its page then shows", async () => {
    expect(await addDiscountAction("ms-1", { discountId: "d-1", note: "Card seen" })).toEqual({ success: true })
    expect(addMembershipDiscount).toHaveBeenCalledExactlyOnceWith("ms-1", { discountId: "d-1", note: "Card seen" })
    expect(revalidatePath).toHaveBeenCalledWith("/community/memberships/[id]", "page")
  })

  it("show the next bill before they are added, and save nothing", async () => {
    const preview = { nextBill: null, usualNetHt: 370 }
    vi.mocked(previewMembershipDiscount).mockResolvedValue(preview as never)
    expect(await previewDiscountAction("ms-1", { discountId: "d-1" })).toEqual({ success: true, preview })
    expect(addMembershipDiscount).not.toHaveBeenCalled()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it.each([
    ["discount_not_eligible", 422, 'Discount "STUDENT" cannot be applied to this membership', "STUDENT cannot be used for this membership. Choose another one."],
    ["discount_not_eligible", 422, 'Discount "STUDENT" is not for "Full time", the plan this membership moves to', "This membership moves to Full time, and STUDENT is not for that plan. Choose another one, or drop the planned change first."],
    ["discount_not_eligible", 422, 'Discount "STUDENT" would change nothing: this plan is sold once and its only bill is made', "This plan is sold once and its only bill is made, so STUDENT would take nothing off."],
    ["discount_not_eligible", 422, 'The last day of discount "STUDENT" is over', "The last day of STUDENT is over. Choose a later one."],
    ["discounts_not_combinable", 422, 'Discount "SUMMER" cannot be combined with "STUDENT"', "SUMMER cannot be combined with STUDENT."],
    ["discount_already_given", 422, 'Discount "STUDENT" is on this membership already', "STUDENT is on this membership already."],
    ["discount_not_found", 404, 'Discount with id "0b1c" not found', "A chosen discount no longer exists. Close the form and open it again."],
    ["membership_ended", 409, "x", "This membership is cancelled or has ended, so its discounts can no longer change."],
    ["membership_not_found", 404, "x", "This membership no longer exists."],
  ])("are refused with %s in plain words, before and at the save", async (type, status, detail, error) => {
    vi.mocked(addMembershipDiscount).mockRejectedValue(refused(type, detail, status))
    vi.mocked(previewMembershipDiscount).mockRejectedValue(refused(type, detail, status))
    expect(await addDiscountAction("ms-1", { discountId: "d-1" })).toMatchObject({ success: false, error })
    expect(await previewDiscountAction("ms-1", { discountId: "d-1" })).toMatchObject({ success: false, error })
  })

  it("may be added although no answer came back, as a free week can be given twice", async () => {
    vi.mocked(addMembershipDiscount).mockRejectedValue(new Error("timeout"))
    expect(await addDiscountAction("ms-1", { discountId: "d-1" })).toMatchObject({
      success: false,
      error: "No clear answer came back, so the discount may or may not be added. Reload the page before you try again.",
    })
  })

  it("are taken off by the membership’s own row", async () => {
    expect(await removeDiscountAction({}, form({ id: "ms-1", rowId: "row-1" }))).toEqual({ success: true })
    expect(removeMembershipDiscount).toHaveBeenCalledExactlyOnceWith("ms-1", "row-1")
    expect(revalidatePath).toHaveBeenCalledWith("/community/memberships/[id]", "page")
  })

  it.each([
    ["membership_sold_once", 409, "This plan is sold once and its only bill has this discount, so it stays."],
    ["membership_discount_not_found", 404, "A discount is no longer on this membership. Reload the page."],
    ["membership_ended", 409, "This membership is cancelled or has ended, so its discounts can no longer change."],
  ])("stay on after %s, and staff read why", async (type, status, error) => {
    vi.mocked(removeMembershipDiscount).mockRejectedValue(refused(type, "x", status))
    expect(await removeDiscountAction({}, form({ id: "ms-1", rowId: "row-1" }))).toMatchObject({ success: false, error })
  })
})
