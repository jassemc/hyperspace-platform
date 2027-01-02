import { beforeEach, expect, it, vi } from "vitest"
import { HttpError } from "@hscowork/service-generator/runtime"
import { createOpportunity, getOpportunity, onboardLead, quoteOnboarding, updateOpportunity } from "@/lib/service"
import { createOpportunityAction, onboardLeadAction, openOpportunityAction, quoteOnboardingAction, updateOpportunityAction } from "./actions"

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({ createOpportunity: vi.fn(), getOpportunity: vi.fn(), onboardLead: vi.fn(), quoteOnboarding: vi.fn(), updateOpportunity: vi.fn() }))

const form = (fields: Record<string, string>) => {
  const data = new FormData()
  for (const [name, value] of Object.entries({ opportunityId: "o-1", startsAt: "2027-02-01", ...fields })) data.set(name, value)
  return data
}
const refused = new HttpError("x", 422, { type: "discounts_not_combinable", detail: 'Discount "SUMMER" cannot be combined with "STUDENT"' })

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(onboardLead).mockResolvedValue({} as never)
})

it("sends the discounts as a list, and never a code", async () => {
  const discounts = [{ discountId: "d-1", lastDay: "2027-09-30" }, { discountId: "d-2" }]
  await onboardLeadAction({}, form({ discounts: JSON.stringify(discounts) }))
  const sent = vi.mocked(onboardLead).mock.calls[0][0]
  expect(sent.discounts).toEqual(discounts)
  expect(sent).not.toHaveProperty("discountCode")
})

it("sends an empty list when none is chosen", async () => {
  await onboardLeadAction({}, form({}))
  expect(vi.mocked(onboardLead).mock.calls[0][0].discounts).toEqual([])
})

it("says in plain words why a price or a save is refused", async () => {
  vi.mocked(onboardLead).mockRejectedValue(refused)
  vi.mocked(quoteOnboarding).mockRejectedValue(refused)
  const error = "SUMMER cannot be combined with STUDENT."
  expect(await onboardLeadAction({}, form({}))).toMatchObject({ success: false, error })
  expect(await quoteOnboardingAction({ opportunityId: "o-1", discounts: [] })).toEqual({ error, problemType: "discounts_not_combinable" })
})

it("says that the sale may be saved when its voucher is used at the second try", async () => {
  const used = new HttpError("x", 409, { type: "voucher_used", detail: "Voucher K7PM-4XQ2 was used on 3 Jan 2027 for a membership" })
  vi.mocked(onboardLead).mockRejectedValueOnce(new Error("timeout")).mockRejectedValue(used)
  const first = await onboardLeadAction({}, form({}))
  expect(first.error).toBe("No clear answer came back, so the membership may or may not be made. Look at the person’s page before you try again.")
  expect(await onboardLeadAction(first, form({}))).toMatchObject({ error: "This voucher was just used, so the sale may be saved already. Look at the person’s page first." })
})

it("says that the sale may be saved when the opportunity is closed at the second try", async () => {
  const closed = new HttpError("x", 409, { type: "opportunity_already_closed", detail: "This opportunity is already closed (won/lost) — reopen it first" })
  vi.mocked(onboardLead).mockRejectedValue(closed)
  expect((await onboardLeadAction({}, form({}))).error).toBe("This opportunity is already closed. Set its stage back to an open one first.")
  expect((await onboardLeadAction({ unsure: true }, form({}))).error).toBe(
    "This opportunity is closed now, so the sale may be saved already. Look at the person’s page first."
  )
})

it("sends why a lead is lost, and leaves the reason alone when the form has no such field", async () => {
  await updateOpportunityAction({}, form({ id: "o-1", stage: "lost", lostReason: " Too far " }))
  await updateOpportunityAction({}, form({ id: "o-1", stage: "contacted" }))
  const [[, lost], [, moved]] = vi.mocked(updateOpportunity).mock.calls
  expect(lost).toMatchObject({ stage: "lost", lostReason: "Too far" })
  expect(moved.lostReason).toBeUndefined()

  await createOpportunityAction({}, form({ memberId: "m-1", interest: "coworking", stage: "lost", lostReason: "Too far" }))
  expect(createOpportunity).toHaveBeenCalledWith(expect.objectContaining({ stage: "lost", lostReason: "Too far" }))
})

it("sends the stage only when it was changed, so an old form never reopens a closed one", async () => {
  await updateOpportunityAction({}, form({ id: "o-1", stage: "new", previousStage: "new", notes: "called" }))
  await updateOpportunityAction({}, form({ id: "o-1", stage: "tour", previousStage: "new" }))
  const [[, same], [, changed]] = vi.mocked(updateOpportunity).mock.calls
  expect(same).toMatchObject({ notes: "called" })
  expect(same.stage).toBeUndefined()
  expect(changed.stage).toBe("tour")
})

it("gives no desk that staff took back after a refused try", async () => {
  vi.mocked(onboardLead).mockRejectedValueOnce(new HttpError("x", 409, { type: "resource_held", detail: "x" }))
  const first = await onboardLeadAction({}, form({ requestedResourceId: "seat-3" }))
  await onboardLeadAction(first, form({ requestedResourceId: "" }))
  expect(vi.mocked(updateOpportunity).mock.calls).toEqual([
    ["o-1", { requestedResourceId: "seat-3" }],
    ["o-1", { requestedResourceId: null }],
  ])
})

it("leaves a room that cannot be given on the opportunity, unless another is chosen", async () => {
  await onboardLeadAction({}, form({ requestedResourceId: "", keepRequestedRoom: "true" }))
  expect(updateOpportunity).not.toHaveBeenCalled()
  await onboardLeadAction({}, form({ requestedResourceId: "seat-3", keepRequestedRoom: "true" }))
  expect(updateOpportunity).toHaveBeenCalledWith("o-1", { requestedResourceId: "seat-3" })
})

it("opens one opportunity with one call, by its id", async () => {
  vi.mocked(getOpportunity).mockResolvedValue({ id: "o-1" } as never)
  expect(await openOpportunityAction("o-1")).toEqual({ id: "o-1" })
  expect(getOpportunity).toHaveBeenCalledExactlyOnceWith("o-1")
})
