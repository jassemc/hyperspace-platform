import { describe, expect, it } from "vitest"
import type { CurrentPlanDto } from "@/lib/service/HsService"
import { currentPlanNotes } from "./current-plan-notes"

const plan = (over: Partial<CurrentPlanDto> = {}): CurrentPlanDto => ({
  membershipId: "ms",
  name: "Full time",
  status: "active",
  startsAt: "2026-12-01",
  endsAt: null,
  heldBy: "member",
  ...over,
})

describe("currentPlanNotes", () => {
  it("says nothing about an open-ended plan of their own", () => {
    expect(currentPlanNotes(plan(), "member")).toEqual([])
    expect(currentPlanNotes(plan({ heldBy: "company" }), "company")).toEqual([])
  })

  it("says when it starts and ends", () => {
    expect(currentPlanNotes(plan({ status: "pending", startsAt: "2027-01-05", endsAt: "2027-06-30" }), "member")).toEqual([
      "From 5 Jan 2027",
      "Until 30 Jun 2027",
    ])
  })

  it("says that it is paused, and who holds it when that is not the row", () => {
    expect(currentPlanNotes(plan({ status: "paused" }), "member")).toEqual(["Paused"])
    expect(currentPlanNotes(plan({ heldBy: "company" }), "member")).toEqual(["Through the company"])
    expect(currentPlanNotes(plan(), "company")).toEqual(["Held by one person"])
  })
})
