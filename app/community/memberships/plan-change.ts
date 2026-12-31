import { sentence } from "@/components/record/account"
import { formatSum } from "@/lib/format"
import type { MembershipDto, PlanChangeDto } from "@/lib/service/HsService"
import { membershipSnapshot } from "./membership-snapshot"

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

const sumOf = (change: PlanChangeDto, kind: string) =>
  change.lines.filter((line) => line.kind === kind).reduce((sum, { amountHt }) => sum + amountHt, 0)

/** The API's answer as the lines of a bill, before VAT. They add up to `total`. */
export function planChangeBill(change: PlanChangeDto) {
  const { invoicedHt, cycleNetHt, totalHt } = change
  const deposit = sumOf(change, "deposit")
  const setupFee = sumOf(change, "setup_fee")
  return {
    lines: [
      { label: change.planName, amount: formatSum(cycleNetHt) },
      ...(invoicedHt === 0 ? [] : [{ label: "Already invoiced", amount: formatSum(-invoicedHt) }]),
      ...(deposit === 0 ? [] : [{ label: "Deposit to add", amount: formatSum(deposit) }]),
      ...(setupFee === 0 ? [] : [{ label: "Setup fee", amount: formatSum(setupFee) }]),
    ],
    totalLabel: totalHt < 0 ? "To give back, HT" : "To invoice, HT",
    total: formatSum(Math.abs(totalHt)),
  }
}

/** What is left of each kind of credit once the change counts, and why. */
export const planChangeCredits = ({ credits }: PlanChangeDto): string[] =>
  credits.map(({ creditType, granted, used, available }) => {
    if (granted === 0) return `${sentence(creditType)}: none with the new plan`
    const left = `${sentence(creditType)}: ${available} left`
    return used > 0 ? `${left}, ${granted} from the new plan less ${used} already used` : left
  })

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
  discount_not_eligible: "This discount cannot be used for this plan any more.",
}
