import { describe, expect, it } from "vitest"
import type { OpportunityDto } from "@/lib/service/HsService"
import { answeredLeads, openRequests } from "./answered-leads"

const lead = (id: string, over: Partial<OpportunityDto> = {}) =>
  ({ id, stage: "new", interest: "coworking", booking: null, requestedPlanId: null, createdAt: "2026-12-20T09:00:00.000Z", ...over }) as OpportunityDto

describe("openRequests", () => {
  it("leaves out what is closed, and what a booking answers", () => {
    const booking = { id: "b1" } as OpportunityDto["booking"]
    const all = [lead("a"), lead("b", { stage: "won" }), lead("c", { stage: "lost" }), lead("d", { booking }), lead("e", { stage: "quote" })]
    expect(openRequests(all).map(({ id }) => id)).toEqual(["a", "e"])
  })
})

describe("answeredLeads", () => {
  const leads = [lead("same", { requestedPlanId: "p1" }), lead("other", { requestedPlanId: "p2" }), lead("any")]

  it("is the ones that asked for this plan, or for none", () => {
    expect(answeredLeads(leads, "p1", {})).toEqual(["same", "any"])
  })
  it("follows what staff ticked and unticked", () => {
    expect(answeredLeads(leads, "p1", { same: false, other: true })).toEqual(["other", "any"])
  })
})
