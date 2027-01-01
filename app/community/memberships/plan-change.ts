import { sentence } from "@/components/record/account"
import { formatCalendarDate, formatHt, formatTtc, formatTtcAmount } from "@/lib/format"
import type { ChangePlanDto, GivenDiscountDto, MembershipDiscountDto, MembershipDto, PlanChangeDto, PlanDto } from "@/lib/service/HsService"
import { membershipSnapshot } from "./membership-snapshot"
import { agreedAmount } from "./quote-price"

/** Why this membership cannot get another plan or price; null when it can. */
export function planChangeBlocker(membership: MembershipDto): string | null {
  if (membership.cancelledAt) return "A cancelled membership keeps its plan and price"
  if (membership.status === "ended") return "An ended membership keeps its plan and price"
  if (membershipSnapshot(membership).plan?.kind !== "recurring") return "Only for a membership that renews"
  return null
}

/** Why this price cannot be saved while another change waits; null when only the API can tell. */
export function priceChangeBlocker(membership: MembershipDto, priceHt: number | undefined): string | null {
  const planned = membership.plannedChange
  if (!planned) return null
  if (!planned.priceOnly) return `A move to ${planned.planName} is planned. Drop it first.`
  return priceHt === membershipSnapshot(membership).plan?.priceHt
    ? "This is the price they pay already. To keep it, drop the planned change."
    : null
}

/** What the membership keeps once its planned change is dropped. */
export const keptAfterDrop = ({ plannedChange }: MembershipDto): string =>
  plannedChange?.priceOnly ? "keeps its price" : "keeps its plan"

/** The discounts a planned change ends and adds, a line for each. */
export function plannedDiscounts({ discounts, plannedChange }: Pick<MembershipDto, "discounts" | "plannedChange">): string[] {
  if (!plannedChange) return []
  // An older API sends neither.
  const gone = plannedChange.removedDiscountIds ?? []
  const added = plannedChange.addedDiscounts ?? []
  const ends = discounts.filter(({ id }) => gone.includes(id)).map(({ code }) => code)
  const adds = added.map(({ code, voucherCode }) => (voucherCode ? `${code} from voucher ${voucherCode}` : code))
  return [...(ends.length > 0 ? [`Ends ${ends.join(", ")}`] : []), ...(adds.length > 0 ? [`Adds ${adds.join(", ")}`] : [])]
}

/** The vouchers a planned change holds. They open again when it is replaced. */
export const plannedVouchers = ({ plannedChange }: Pick<MembershipDto, "plannedChange">): string[] =>
  (plannedChange?.addedDiscounts ?? []).flatMap(({ voucherCode }) => voucherCode ?? [])

const sumOf = (change: PlanChangeDto, kind: string) =>
  change.lines.filter((line) => line.kind === kind).reduce((sum, { amountHt }) => sum + amountHt, 0)

const withVat = ({ amountHt, vat }: PlanChangeDto["lines"][number]) => amountHt + vat

const ttcOf = (change: PlanChangeDto, kind: string) =>
  change.lines.filter((line) => line.kind === kind).reduce((sum, line) => sum + withVat(line), 0)

/** The API's answer as the lines of a bill, with VAT. They add up to `total`. */
export function planChangeBill(change: PlanChangeDto) {
  const { invoicedHt, invoicedTtc, cycleNetHt, cycleNetTtc, totalHt, totalTtc } = change
  const deposit = ttcOf(change, "deposit")
  const setupFee = ttcOf(change, "setup_fee")
  const feesTtc = ttcOf(change, "plan_fee")
  // What this period costs with every discount on its bill. The usual price has only those that last always.
  const periodHt = Math.round((sumOf(change, "plan_fee") + sumOf(change, "discount") + invoicedHt) * 1000) / 1000
  const periodTtc = feesTtc + ttcOf(change, "discount") + invoicedTtc
  const period =
    invoicedHt === 0
      ? [
          { label: change.planName, amount: formatTtcAmount(feesTtc) },
          ...change.lines
            .filter(({ kind }) => kind === "discount")
            .map((line) => ({ label: `Discount ${line.discountCode}`, amount: formatTtcAmount(withVat(line)) })),
        ]
      : // Its lines are only the difference to what was invoiced.
        [
          { label: change.planName, amount: formatTtcAmount(periodTtc) },
          { label: "Already invoiced", amount: formatTtcAmount(-invoicedTtc) },
        ]
  return {
    lines: [
      ...period,
      ...(deposit === 0 ? [] : [{ label: "Deposit to add", amount: formatTtcAmount(deposit) }]),
      ...(setupFee === 0 ? [] : [{ label: "Setup fee", amount: formatTtcAmount(setupFee) }]),
    ],
    totalLabel: totalHt < 0 ? "To give back" : "To invoice",
    total: formatTtc(Math.abs(totalTtc)),
    ht: formatHt(Math.abs(totalHt)),
    then: periodHt === cycleNetHt ? null : { label: "Then every time", amount: formatTtc(cycleNetTtc) },
  }
}

/** What is left of each kind of credit once the change counts, and why. */
export const planChangeCredits = ({ credits }: PlanChangeDto): string[] =>
  credits.map(({ creditType, granted, used, available }) => {
    if (granted === 0) return `${sentence(creditType)}: none with the new plan`
    const left = `${sentence(creditType)}: ${available} left`
    return used > 0 ? `${left}, ${granted} from the new plan less ${used} already used` : left
  })

export interface HeldDiscount {
  discount: MembershipDiscountDto
  detail: string
  /** It stays with the new plan. */
  ticked: boolean
  /** Staff cannot choose. */
  locked: boolean
  /** Used up or over, so a change now can only take it off the current bill. */
  onBillOnly: boolean
}

const left = (count: number, what: string) => `${count} ${what}${count === 1 ? "" : "s"} left`

/** How long a discount of a membership goes on. */
function goesOn({ billsLeft, freeDaysLeft, lastDay }: MembershipDiscountDto): string {
  if (freeDaysLeft != null) return left(freeDaysLeft, "free day")
  const lasts = billsLeft == null ? "Always" : left(billsLeft, "bill")
  return lastDay ? `${lasts}, until ${formatCalendarDate(lastDay)}` : lasts
}

/** The discounts a membership has, and what a move to another plan does with each. */
export function heldDiscounts(
  { discounts, runningBillDiscounts }: Pick<MembershipDto, "discounts" | "runningBillDiscounts">,
  { planId, startsFrom, unticked }: { planId: string; startsFrom: ChangePlanDto["startsFrom"] | ""; unticked: string[] }
): HeldDiscount[] {
  const row = (discount: MembershipDiscountDto, onBillOnly: boolean): HeldDiscount => {
    const { id, kind, scope } = discount
    if (kind === "resource_rate") return { discount, detail: "On room bookings, so it stays.", ticked: true, locked: true, onBillOnly }
    const fits = scope.all || scope.ids.includes(planId)
    const words = [onBillOnly && "On the current bill only.", !fits && "Not for this plan, so it ends with this change."].filter(Boolean)
    return { discount, detail: words.join(" ") || goesOn(discount), ticked: fits && !unticked.includes(id), locked: !fits, onBillOnly }
  }
  return [
    ...discounts.map((discount) => row(discount, false)),
    ...(startsFrom === "now" ? (runningBillDiscounts ?? []).map((discount) => row(discount, true)) : []),
  ]
}

/** Those that stand beside new ones once the change counts, and the ids that cannot be given again. */
export function keptBeside(held: HeldDiscount[], startsFrom: ChangePlanDto["startsFrom"] | "", nextRenewalAt: string | null | undefined) {
  const from = startsFrom === "next_renewal" ? nextRenewalAt : null
  const kept = held.filter(({ ticked, discount: { lastDay } }) => ticked && !(from && lastDay && lastDay < from))
  return {
    rows: kept.map(({ discount }) => discount),
    // Free time can be earned twice.
    taken: kept.flatMap(({ onBillOnly, discount: { discountId, freeCount } }) => (discountId && !freeCount && !onBillOnly ? [discountId] : [])),
  }
}

/** Why a change now cannot be saved: one on the current bill may have to go, so that bill must be read first. */
export function billBlocker(startsFrom: ChangePlanDto["startsFrom"] | "", { loading, failed }: { loading: boolean; failed: boolean }): string | null {
  if (startsFrom !== "now") return null
  if (failed) return "What is on the current bill could not be loaded. Close the form and open it again."
  return loading ? "Loading the discounts…" : null
}

/** The answers of the form as the API takes them; null until all is chosen. */
export function planChangeTerms({
  plan,
  startsFrom,
  extraIds,
  given,
  held,
  agreed,
}: {
  plan: Pick<PlanDto, "id" | "extras"> | undefined
  startsFrom: ChangePlanDto["startsFrom"] | ""
  extraIds: string[]
  given: GivenDiscountDto[]
  held: HeldDiscount[]
  agreed: { priceHt: string; deposit: string }
}): ChangePlanDto | null {
  if (!plan || !startsFrom) return null
  return {
    planId: plan.id,
    startsFrom,
    // Extras belong to a plan: one the plan does not have never counts.
    extraIds: (plan.extras ?? []).filter(({ id }) => extraIds.includes(id)).map(({ id }) => id),
    // Always both, even empty: without them the API ends every discount the membership has.
    discounts: given,
    removeDiscountIds: held.filter(({ ticked }) => !ticked).map(({ discount }) => discount.id),
    priceHt: agreedAmount(agreed.priceHt),
    deposit: agreedAmount(agreed.deposit),
  }
}

/** The API's refusals for a change of plan or price, in the UI's words. */
export const PLAN_CHANGE_PROBLEMS: Record<string, string> = {
  membership_renewal_due: "The current period is not billed yet. Choose the next renewal, then renew the membership.",
  membership_billed_ahead: "The next period is already billed. Choose the next renewal.",
  plan_cycle_over: "One period of this plan would already be over. Choose the next renewal.",
  membership_end_reached: "This membership ends before its next renewal. Move its last day first.",
  membership_ended: "This membership is cancelled or has ended.",
  membership_not_recurring: "Only a membership that renews can change plan or price.",
  plan_not_recurring: "This plan is sold once. Choose one that renews.",
  price_unchanged: "This is the price they pay already.",
  plan_change_planned: "A move to another plan is planned. Drop it first.",
  plan_archived: "That plan is no longer sold. Choose another one.",
  extra_not_on_plan: "One of the extras is no longer offered with this plan. Close the form and open it again.",
}
