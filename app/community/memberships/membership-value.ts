import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { shortDay } from "@/components/record/account"
import type { MembershipCycleDto, MembershipDiscountDto, MembershipDto, MembershipNextBillDto } from "@/lib/service/HsService"
import { formatHt, formatTtcAmount } from "@/lib/format"
import { membershipSnapshot, type SnapshotExtra } from "./membership-snapshot"

/** How long a cycle is; null for a plan sold once, which has only one bill. */
export function cycleMonthsOf(membership: MembershipDto): number | null {
  const { plan } = membershipSnapshot(membership)
  return plan?.kind === "one_off" ? null : (plan?.cycleMonths ?? 1)
}

/**
 * Pure: safe to import from client components. What a membership usually bills
 * per cycle, as the API charges it: plan and extras at list price, what the
 * discounts take off as a negative number, and the total. Nothing is
 * added up here. Deposits and setup fees are one-off and stay out of it.
 */
export interface MembershipValue extends MembershipCycleDto {
  extras: SnapshotExtra[]
  /** Those behind `discountHt`: they last always, or were on the only bill of a plan sold once. */
  discounts: MembershipDiscountDto[]
}

export function membershipValue(membership: MembershipDto): MembershipValue {
  const once = cycleMonthsOf(membership) === null
  return {
    ...membership.cycle,
    extras: membershipSnapshot(membership).extras,
    discounts: membership.discounts.filter(
      ({ kind, billsLeft, freeDaysLeft }) => kind === "plan" && (once || (billsLeft == null && freeDaysLeft == null))
    ),
  }
}

/** The usual price beside the next bill: with a planned change that of the plan or price to come, as the bill is. */
export function usualPrice({ cycle, plannedChange }: Pick<MembershipDto, "cycle" | "plannedChange">): { label: string; amountHt: number; amountTtc: number } {
  if (!plannedChange) return { label: "Usual price", amountHt: cycle.totalHt, amountTtc: cycle.totalTtc }
  const { priceOnly, planName, cycleNetHt, cycleNetTtc } = plannedChange
  return { label: priceOnly ? "Usual price from then" : `Usual price with ${planName}`, amountHt: cycleNetHt, amountTtc: cycleNetTtc }
}

/** The codes behind an amount: "STUDENT, LOYAL". */
export const codesOf = (discounts: Pick<MembershipDiscountDto, "code">[]): string => discounts.map(({ code }) => code).join(", ")

/**
 * Says what the figure is made of, so a total nobody recognises can be traced
 * back to the list price, what the discounts took off and the extras on top.
 * With VAT, as the total is. Null when the total is just the plan and there is nothing to explain.
 */
export function valueBreakdown({
  planListTtc,
  discountTtc,
  extras,
  extrasTtc,
  discounts,
}: MembershipValue): string | null {
  if (extras.length === 0 && discounts.length === 0) return null

  const off = discounts.length > 0 && discountTtc !== 0 ? ` − ${formatTtcAmount(-discountTtc)} (${codesOf(discounts)})` : ""
  const addOns =
    extras.length > 0
      ? ` + ${extras.length} extra${extras.length > 1 ? "s" : ""} (${formatTtcAmount(extrasTtc)})`
      : ""
  return `${formatTtcAmount(planListTtc)} plan${addOns}${off}`
}

/** A calendar day in a sentence: "today", else "1 Feb", with the year when it is not this one. */
export const dayWords = (day: string, today: string): string => (day === today ? "today" : shortDay(day, today, "UTC"))

function takesOff(discount: MembershipDiscountDto): string {
  const { kind, percentOff, amountOffHt, planFeeOnly, freeCount } = discount
  if (freeCount) return formatDiscountValue(discount)
  const amount = percentOff == null ? formatHt(amountOffHt) : `${percentOff}%`
  if (kind === "resource_rate") return `${amount} off room bookings`
  return `${amount} off the plan${planFeeOnly || percentOff == null ? "" : " and extras"}`
}

/** What the API takes for one month of free time. */
const FREE_DAYS_A_MONTH = 30

interface BillsToCome {
  /** The day of the next bill: null when none will come, left out when it was not read. */
  nextStart?: string | null
  /** The free days older discounts take first. */
  daysBefore?: number
  /** The API read the next bill and this discount takes nothing off it. */
  notOnNext?: boolean
}

const endsBefore = ({ lastDay }: MembershipDiscountDto, nextStart: string | null | undefined): boolean =>
  Boolean(nextStart && lastDay && lastDay < nextStart)

function goesOn({ billsLeft, freeDaysLeft }: MembershipDiscountDto, cycleMonths: number, daysBefore: number): string {
  if (freeDaysLeft != null) {
    const open = FREE_DAYS_A_MONTH * cycleMonths - daysBefore
    if (open <= 0) return "after the other free time"
    return freeDaysLeft <= open ? "on the next bill" : `${freeDaysLeft} free days left`
  }
  if (billsLeft == null) return "always"
  return billsLeft === 1 ? "on the next bill" : `on the next ${billsLeft} bills`
}

function lastsHowLong(discount: MembershipDiscountDto, today: string, cycleMonths: number | null, { nextStart, daysBefore = 0, notOnNext }: BillsToCome): string {
  const { kind, lastDay } = discount
  const until = lastDay ? `, until ${dayWords(lastDay, today)}` : ""
  if (kind !== "plan") return `always${until}`
  if (cycleMonths === null) return `on its only bill${until}`
  if (nextStart === null) return "on no further bill"
  if (lastDay && endsBefore(discount, nextStart)) return `ends ${dayWords(lastDay, today)}, before the next bill`
  if (notOnNext) return "not on the next bill"
  return `${goesOn(discount, cycleMonths, daysBefore)}${until}`
}

/** One discount of a membership in words. `cycleMonths` is null for a plan sold once. */
export function discountLine(
  discount: MembershipDiscountDto,
  today: string,
  cycleMonths: number | null,
  bills: BillsToCome = {}
): { title: string; value: string; lasts: string } {
  return { title: discount.code, value: takesOff(discount), lasts: lastsHowLong(discount, today, cycleMonths, bills) }
}

/** The API refuses it once a membership is cancelled or has ended. */
export const discountsCanChange = ({ cancelledAt, status }: MembershipDto): boolean => !cancelledAt && status !== "ended"

/** The discounts of a membership, then those that are on its current bill only. */
export function discountRows(membership: MembershipDto, today: string) {
  const { discounts, runningBillDiscounts = [], status } = membership
  const cycleMonths = cycleMonthsOf(membership)
  const changes = discountsCanChange(membership)
  const { nextBill, plannedChange } = membership
  const nextStart = nextBill && nextBill.startsAt
  // The next bill is already on the terms of a change that waits.
  const billMonths = cycleMonths === null ? null : (plannedChange?.cycleMonths ?? cycleMonths)
  // A planned move can take a discount off, or those before it leave nothing to pay.
  const notOnNext = ({ code }: MembershipDiscountDto) =>
    nextBill != null && !nextBill.lines.some(({ kind, discountCode }) => kind === "discount" && discountCode === code)
  // The days of one bill are shared, and the API lists the oldest discount first, as it bills them.
  const freeDaysBefore = (at: number) =>
    discounts
      .slice(0, at)
      .filter((discount) => discount.kind === "plan" && !endsBefore(discount, nextStart) && !notOnNext(discount))
      .reduce((days, { freeDaysLeft }) => days + (freeDaysLeft ?? 0), 0)
  return [
    ...discounts.map((discount, at) => ({
      discount,
      ...discountLine(discount, today, billMonths, { nextStart, daysBefore: freeDaysBefore(at), notOnNext: notOnNext(discount) }),
      removable: changes && !(discount.kind === "plan" && cycleMonths === null),
    })),
    ...runningBillDiscounts.map((discount) => ({
      discount,
      ...discountLine(discount, today, cycleMonths),
      lasts: `on the ${status === "ended" ? "last" : "current"} bill only`,
      removable: false,
    })),
  ]
}

/** The API's lines of the next bill, with VAT. Its fees are the plan, then the extras. */
export function nextBillLines({ lines }: MembershipNextBillDto, extraNames: string[] = []): { label: string; amount: string }[] {
  let fees = 0
  const label = ({ kind, discountCode, description }: MembershipNextBillDto["lines"][number]) => {
    if (kind === "discount") return `Discount ${discountCode}`
    if (kind === "deposit") return "Deposit to add"
    if (kind !== "plan_fee") return description
    fees += 1
    return fees === 1 ? "Plan" : (extraNames[fees - 2] ?? "Extra")
  }
  return lines.map((line) => ({ label: label(line), amount: formatTtcAmount(line.amountHt + line.vat) }))
}
