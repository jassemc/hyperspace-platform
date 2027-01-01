import { companyPath } from "@/app/community/companies/[id]/company-route"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { formatHt } from "@/lib/format"
import type { MembershipSnapshot } from "./membership-snapshot"
import type { ChargeDto, MembershipDto } from "@/lib/service/HsService"

/** The deposit still held on a membership, excluding VAT. The API says it on the membership's own page only. */
export const depositHeld = ({ depositHeldHt }: Pick<MembershipDto, "depositHeldHt">): number => depositHeldHt ?? 0

/**
 * The one VAT rate behind a deposit that is held, in percent; null when the plan and its extras have
 * deposits at different rates, where only the API can tell what a part of it comes to.
 */
export function depositVatRate({ plan, extras }: Pick<MembershipSnapshot, "plan" | "extras">): number | null {
  const rates = new Set<number | null>([
    ...(plan?.deposit ? [plan.vatRate ?? null] : []),
    ...extras.filter(({ deposit }) => deposit).map(({ vatRate }) => vatRate),
  ])
  return rates.size === 1 ? [...rates][0] : null
}

/** What is wrong with a typed amount to give back; null when it can be sent. */
export function depositAmountProblem(typed: string, held: number): string | null {
  const amount = Number(typed)
  if (typed.trim() === "" || !(amount > 0)) return "Type an amount above 0."
  return Math.round((held - amount) * 1000) < 0 ? `Only ${formatHt(held)} is held.` : null
}

/** What to ask the API for. No amount means everything held, which is exact where a typed figure might not be. */
export const depositAmount = (amount: number, held: number): number | undefined =>
  Math.round((held - amount) * 1000) === 0 ? undefined : amount

/** Where the new lines wait to be invoiced: the customer's own charges, or all of them. */
export function uninvoicedChargesHref(charges: Pick<ChargeDto, "companyId" | "memberId">[]): string {
  const [{ companyId = null, memberId = null } = {}] = charges
  if (companyId) return `${companyPath(companyId, "charges")}&status=uninvoiced`
  if (memberId) return `${memberPath(memberId, "charges")}&status=uninvoiced`
  return "/billing/charges?status=uninvoiced"
}

/** What to do with a line below zero, whichever document it goes on. */
export const BILL_WHAT_GOES_BACK =
  "Bill it under New invoice. On a receipt the money is recorded as given back at once; on a credit note, record the refund when you hand it over."

/** The API's refusals for giving a deposit back, in the UI's words. */
export const DEPOSIT_PROBLEMS: Record<string, string> = {
  no_deposit_held: "No deposit is held on this membership any more.",
  deposit_return_exceeds_held: "This is more than the deposit still held. Reload to see the current amount.",
}
