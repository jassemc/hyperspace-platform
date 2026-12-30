import { describe, expect, it } from "vitest"
import type { MembershipDto, PlanChangeDto } from "@/lib/service/HsService"
import { planChangeBill, planChangeBlocker, planChangeCredits } from "./plan-change"

const change = (over: Partial<PlanChangeDto>): PlanChangeDto =>
  ({ startsFrom: "now", planName: "Big", cycleNetHt: 300, invoicedHt: 0, totalHt: 300, lines: [], credits: [], ...over }) as PlanChangeDto
const line = (kind: string, amountHt: number) => ({ kind, amountHt }) as PlanChangeDto["lines"][number]
const labels = (bill: ReturnType<typeof planChangeBill>) => bill.lines.map(({ label }) => label)

describe("planChangeBill", () => {
  it("shows what was invoiced and the deposit to add", () => {
    const bill = planChangeBill(change({ invoicedHt: 200, totalHt: 250, lines: [line("plan_fee", 100), line("deposit", 150)] }))

    expect(labels(bill)).toEqual(["Big", "Already invoiced", "Deposit to add"])
    expect(bill.totalLabel).toBe("To invoice, HT")
  })

  it("says to give back when the new plan costs less, without a minus", () => {
    const bill = planChangeBill(change({ cycleNetHt: 200, invoicedHt: 300, totalHt: -100, lines: [line("plan_fee", -100)] }))

    expect(bill.totalLabel).toBe("To give back, HT")
    expect(bill.total).not.toMatch(/[-−]/)
  })
})

it("says which credits are left and why", () => {
  const credits = [
    { creditType: "half_day", granted: 20, used: 4, available: 16 },
    { creditType: "room_hour", granted: 1, used: 0, available: 1 },
    { creditType: "coin", granted: 0, used: 2, available: 0 },
  ]
  expect(planChangeCredits(change({ credits }))).toEqual([
    "Half day: 16 left, 20 from the new plan less 4 already used",
    "Room hour: 1 left",
    "Coin: none with the new plan",
  ])
})

describe("planChangeBlocker", () => {
  const membership = (kind: string, over: object = {}) =>
    ({ status: "active", cancelledAt: null, planSnapshot: { plan: { kind } }, ...over }) as unknown as MembershipDto

  it("allows a running membership that renews, and one that has not started", () => {
    expect(planChangeBlocker(membership("recurring"))).toBeNull()
    expect(planChangeBlocker(membership("recurring", { status: "pending" }))).toBeNull()
  })

  it("refuses a plan sold once, a cancelled and an ended membership", () => {
    expect(planChangeBlocker(membership("one_off"))).toMatch(/renews/)
    expect(planChangeBlocker(membership("recurring", { cancelledAt: "2026-12-01" }))).toMatch(/cancelled/)
    expect(planChangeBlocker(membership("recurring", { status: "ended" }))).toMatch(/ended/)
  })
})
