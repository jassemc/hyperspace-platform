import { describe, expect, it } from "vitest"
import type { MembershipDto } from "@/lib/service/HsService"
import { dueRenewal, renewalWords, renewWords, runs, stillRuns, termEnd } from "./membership-dates"

it("says how long a membership runs", () => {
  expect(runs("2026-12-26", "")).toBe("26 Dec 2026 until cancelled")
  expect(runs("2026-12-26", "2027-01-31")).toBe("26 Dec 2026 to 31 Jan 2027")
  expect(runs("", "")).toBe("")
  expect(runs("2026-12-26", "", true)).toBe("26 Dec 2026 until its credits expire")
})

describe("dueRenewal", () => {
  const membership = (over: Partial<MembershipDto>) => ({ status: "active", nextRenewalAt: "2026-12-01", ...over }) as MembershipDto
  it("names the day a renewal has been waiting since", () => {
    expect(dueRenewal(membership({}), "2026-12-29")).toBe("Renewal due since 1 December")
    expect(dueRenewal(membership({ nextRenewalAt: "2026-12-29" }), "2026-12-29")).toBe("Renewal due today")
  })
  it("says nothing when none is due", () => {
    expect(dueRenewal(membership({ nextRenewalAt: "2027-01-01" }), "2026-12-29")).toBeNull()
    expect(dueRenewal(membership({ nextRenewalAt: null }), "2026-12-29")).toBeNull()
    expect(dueRenewal(membership({ status: "paused" }), "2026-12-29")).toBeNull()
  })
})

describe("renewalWords", () => {
  const words = (autoRenew: boolean, nextRenewalAt: string | null, status: MembershipDto["status"] = "active") =>
    renewalWords({ autoRenew, nextRenewalAt, status }, "2026-12-29")
  it("says how a membership renews", () => {
    expect(words(true, "2027-01-01")).toBe("Renews automatically")
    expect(words(true, "2026-12-29")).toBe("Renews automatically")
    expect(words(false, "2027-01-01")).toBe("Renewed by hand")
    expect(words(false, "2026-12-01")).toBe("Renewed by hand")
  })
  it("asks for one click when a period from before is still open", () => {
    expect(words(true, "2026-12-01")).toBe("Renew it by hand this time, then it renews automatically")
  })
  it("does not ask for it while paused, as a paused membership is not billed", () => {
    expect(words(true, "2026-12-01", "paused")).toBe("Renews automatically")
  })
  it("says nothing when no renewal will come", () => {
    expect(words(true, null)).toBeNull()
  })
})

describe("renewWords", () => {
  it("names the day the added cycle starts", () => {
    expect(renewWords({ nextRenewalAt: "2026-12-15" }, "2026-12-31")).toEqual({
      adds: "It adds the cycle that starts on 15 December, and its charge.",
      ahead: null,
    })
    expect(renewWords({ nextRenewalAt: "2026-12-31" }, "2026-12-31").ahead).toBeNull()
  })
  it("warns when that cycle has not started", () => {
    expect(renewWords({ nextRenewalAt: "2027-02-01" }, "2026-12-31")).toEqual({
      adds: "It adds the cycle that starts on 1 February 2027, and its charge.",
      ahead: "This cycle has not started yet. Renew now only to bill it ahead.",
    })
  })
  it("has no day to name without a next renewal", () => {
    expect(renewWords({ nextRenewalAt: null }, "2026-12-31")).toEqual({ adds: "It adds one more billing cycle, and its charge.", ahead: null })
  })
})

describe("termEnd", () => {
  const membership = (over: Partial<MembershipDto>) =>
    ({ startsAt: "2027-01-04", endsAt: "2027-01-27", cancelledAt: null, ...over }) as MembershipDto
  it("is the last day, except for one cancelled before its first", () => {
    expect(termEnd(membership({ cancelledAt: "2027-01-03" }))).toBe("never started")
    expect(termEnd(membership({}))).toBe("until 27 Jan 2027")
    expect(termEnd(membership({ endsAt: null }))).toBe("open-ended")
  })
})

describe("stillRuns", () => {
  it("is the first one that covers the day", () => {
    const over = { id: "a", endsAt: "2026-12-30" } as MembershipDto
    const open = { id: "b", endsAt: null } as MembershipDto
    expect(stillRuns([over, open], "2026-12-30")).toBe(over)
    expect(stillRuns([over, open], "2026-12-31")).toBe(open)
    expect(stillRuns([over], "2026-12-31")).toBeUndefined()
  })
})
