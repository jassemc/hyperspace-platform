import { describe, expect, it } from "vitest"
import { formatHt, formatSum, formatTtc } from "@/lib/format"
import type { MembershipDiscountDto, MembershipDto, PlanChangeDto, PlanDto } from "@/lib/service/HsService"
import { billBlocker, heldDiscounts, keptBeside, plannedDiscounts, plannedVouchers, planChangeBill, planChangeBlocker, planChangeCredits, planChangeTerms } from "./plan-change"

const change = (over: Partial<PlanChangeDto>): PlanChangeDto =>
  ({ startsFrom: "now", planName: "Big", cycleNetHt: 300, cycleNetTtc: 357, invoicedHt: 0, invoicedTtc: 0, totalHt: 300, totalTtc: 357, lines: [], credits: [], ...over }) as PlanChangeDto
const line = (kind: string, amountHt: number, discountCode: string | null = null) => ({ kind, amountHt, vat: amountHt * 0.19, discountCode }) as PlanChangeDto["lines"][number]
const labels = (bill: ReturnType<typeof planChangeBill>) => bill.lines.map(({ label }) => label)

describe("planChangeBill", () => {
  it("shows what was invoiced and the deposit to add", () => {
    const bill = planChangeBill(change({ invoicedHt: 200, invoicedTtc: 238, totalHt: 250, totalTtc: 297.5, lines: [line("plan_fee", 100), line("deposit", 150)] }))

    expect(labels(bill)).toEqual(["Big", "Already invoiced", "Deposit to add"])
    expect(bill.totalLabel).toBe("To invoice")
    expect([bill.total, bill.ht]).toEqual([formatTtc(297.5), formatHt(250)])
  })

  it("says to give back when the new plan costs less, without a minus", () => {
    const bill = planChangeBill(change({ cycleNetHt: 200, invoicedHt: 300, invoicedTtc: 357, totalHt: -100, totalTtc: -119, lines: [line("plan_fee", -100)] }))

    expect(bill.totalLabel).toBe("To give back")
    expect([bill.total, bill.ht]).toEqual([formatTtc(119), formatHt(100)])
  })

  it("has a line for each discount of the bill, and the usual price when that differs", () => {
    const lines = [line("plan_fee", 200, "STUDENT"), line("plan_fee", 100), line("discount", -40, "STUDENT"), line("discount", -37.333, "FREEWEEK")]
    const bill = planChangeBill(change({ cycleNetHt: 260, cycleNetTtc: 309.4, totalHt: 222.667, lines }))

    expect(bill.lines).toEqual([
      { label: "Big", amount: formatSum(357) },
      { label: "Discount STUDENT", amount: formatSum(-47.6) },
      { label: "Discount FREEWEEK", amount: formatSum(-44.426) },
    ])
    expect(bill.then).toEqual({ label: "Then every time", amount: formatTtc(309.4) })
  })

  it("adds up on an invoiced period too, where the lines are only the difference", () => {
    const lines = [line("plan_fee", 100), line("discount", -56, "FREEWEEK")]
    const bill = planChangeBill(change({ cycleNetHt: 240, cycleNetTtc: 285.6, invoicedHt: 140, invoicedTtc: 166.6, totalHt: 44, lines }))

    expect(bill.lines).toEqual([
      { label: "Big", amount: formatSum(218.96) },
      { label: "Already invoiced", amount: formatSum(-166.6) },
    ])
    expect(bill.then).toEqual({ label: "Then every time", amount: formatTtc(285.6) })
  })

  it("does not repeat a price that stays the same", () => {
    expect(planChangeBill(change({ lines: [line("plan_fee", 300)] })).then).toBeNull()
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

describe("heldDiscounts", () => {
  const held = (id: string, over: Partial<MembershipDiscountDto> = {}) =>
    ({ id, discountId: `d-${id}`, code: id.toUpperCase(), kind: "plan", percentOff: 20, combinable: true, scope: { all: true, ids: [] }, ...over }) as MembershipDiscountDto
  const student = held("student", { lastDay: "2027-01-31" })
  const loyal = held("loyal", { scope: { all: false, ids: ["part"] } })
  const rooms = held("rooms", { kind: "resource_rate", scope: { all: false, ids: ["rate"] } })
  const week = held("week", { percentOff: null, freeCount: 1, freeUnit: "week" })
  const membership = { discounts: [student, loyal, rooms], runningBillDiscounts: [week], nextRenewalAt: "2027-02-01" } as unknown as MembershipDto
  const now = { planId: "full", startsFrom: "now" as const, unticked: [] as string[] }
  const ticks = (rows: ReturnType<typeof heldDiscounts>) => rows.map(({ discount, ticked, locked }) => [discount.id, ticked, locked])

  it("ticks those that fit the new plan, and locks the others off", () => {
    const rows = heldDiscounts(membership, { ...now, startsFrom: "next_renewal" })
    expect(ticks(rows)).toEqual([["student", true, false], ["loyal", false, true], ["rooms", true, true]])
    expect(rows[1].detail).toBe("Not for this plan, so it ends with this change.")
    expect(ticks(heldDiscounts(membership, { ...now, planId: "part", startsFrom: "next_renewal" }))[1]).toEqual(["loyal", true, false])
  })

  it("has those on the current bill only for a change now", () => {
    const last = heldDiscounts(membership, now).at(-1)
    expect(last).toMatchObject({ discount: { id: "week" }, ticked: true, detail: "On the current bill only." })
  })

  it("says how long each one goes on", () => {
    const detail = (over: Partial<MembershipDiscountDto>) =>
      heldDiscounts({ discounts: [held("x", over)] }, { ...now, startsFrom: "next_renewal" })[0].detail
    expect(detail({})).toBe("Always")
    expect(detail({ lastDay: "2027-09-30" })).toBe("Always, until 30 Sept 2027")
    expect(detail({ billsLeft: 1 })).toBe("1 bill left")
    expect(detail({ freeDaysLeft: 5 })).toBe("5 free days left")
  })

  it("follows what staff untick, but never for rooms", () => {
    const rows = heldDiscounts(membership, { ...now, unticked: ["student", "rooms", "week"] })
    expect(rows.filter(({ ticked }) => !ticked).map(({ discount }) => discount.id)).toEqual(["student", "loyal", "week"])
  })

  it("reads a membership that came without its bill", () => {
    expect(heldDiscounts({ ...membership, runningBillDiscounts: undefined }, now)).toHaveLength(3)
  })

  describe("in the terms that are sent", () => {
    const answers = { plan: { id: "full", extras: [] }, startsFrom: "now" as const, extraIds: [], given: [], held: [], agreed: { priceHt: "", deposit: "" } }

    it("are always there, as the API reads a change without them as one that keeps none", () => {
      expect(planChangeTerms(answers)).toEqual({
        planId: "full",
        startsFrom: "now",
        extraIds: [],
        discounts: [],
        removeDiscountIds: [],
        priceHt: undefined,
        deposit: undefined,
      })
    })

    it("are the new ones, and the rows staff untick or the plan does not take", () => {
      const rows = heldDiscounts(membership, { ...now, unticked: ["week"] })
      const terms = planChangeTerms({ ...answers, given: [{ discountId: "d-new" }], held: rows })
      expect(terms).toMatchObject({ discounts: [{ discountId: "d-new" }], removeDiscountIds: ["loyal", "week"] })
    })

    it("wait for a plan and a day, and leave out extras of another plan", () => {
      expect(planChangeTerms({ ...answers, plan: undefined })).toBeNull()
      expect(planChangeTerms({ ...answers, startsFrom: "" })).toBeNull()
      const extras = [{ id: "locker" }] as PlanDto["extras"]
      expect(planChangeTerms({ ...answers, plan: { id: "full", extras }, extraIds: ["locker", "old"] })?.extraIds).toEqual(["locker"])
    })
  })

  it("must be read whole before a change now", () => {
    const unread = "What is on the current bill could not be loaded. Close the form and open it again."
    expect(billBlocker("now", { loading: false, failed: true })).toBe(unread)
    expect(billBlocker("now", { loading: true, failed: false })).toBe("Loading the discounts…")
    expect(billBlocker("now", { loading: false, failed: false })).toBeNull()
    expect(billBlocker("next_renewal", { loading: false, failed: true })).toBeNull()
  })

  it("puts beside new ones only what still counts when the change does", () => {
    const beside = (startsFrom: "now" | "next_renewal") => {
      const { rows, taken } = keptBeside(heldDiscounts(membership, { ...now, startsFrom }), startsFrom, membership.nextRenewalAt)
      return [rows.map(({ id }) => id), taken]
    }
    // The free week may be given again, and one whose last day is over by then does not count.
    expect(beside("now")).toEqual([["student", "rooms", "week"], ["d-student", "d-rooms"]])
    expect(beside("next_renewal")).toEqual([["rooms"], ["d-rooms"]])
  })
})

describe("plannedDiscounts", () => {
  const discounts = [{ id: "row-1", code: "STUDENT" }, { id: "row-2", code: "LOYAL" }, { id: "row-3", code: "SUMMER" }]
  const words = (plannedChange: object | null) => plannedDiscounts({ discounts, plannedChange } as unknown as MembershipDto)

  it("names what a planned move ends and adds, and the voucher behind it", () => {
    const addedDiscounts = [{ code: "FREEWEEK", voucherCode: "K7PM-4XQ2" }, { code: "TEAM", voucherCode: null }]
    expect(words({ removedDiscountIds: ["row-1", "row-3"], addedDiscounts })).toEqual([
      "Ends STUDENT, SUMMER",
      "Adds FREEWEEK from voucher K7PM-4XQ2, TEAM",
    ])
  })

  it("reads a change of an older API, which names none", () => {
    expect(words({ planName: "Full Time" })).toEqual([])
    expect(plannedVouchers({ plannedChange: { planName: "Full Time" } } as unknown as MembershipDto)).toEqual([])
  })

  it("knows the vouchers it holds", () => {
    const addedDiscounts = [{ code: "FREEWEEK", voucherCode: "K7PM-4XQ2" }, { code: "TEAM", voucherCode: null }]
    expect(plannedVouchers({ plannedChange: { addedDiscounts } } as unknown as MembershipDto)).toEqual(["K7PM-4XQ2"])
    expect(plannedVouchers({ plannedChange: null } as MembershipDto)).toEqual([])
  })

  it("has nothing to say when no discount changes", () => {
    expect(words({ removedDiscountIds: [], addedDiscounts: [] })).toEqual([])
    expect(words(null)).toEqual([])
  })
})
