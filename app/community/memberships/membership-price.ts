import type { DiscountDto, ExtraDto, PlanDto } from "@/lib/service/HsService"
import { formatSum, formatTtc } from "@/lib/format"
import { applyDiscount } from "@/lib/pricing/discount-math"
import type { DeskMethod, SaleDocument } from "@/components/form/document"

interface PriceLine {
  label: string
  amount: string
}

export interface MembershipPrice {
  /** What is paid every time, before VAT, then the VAT. */
  lines: PriceLine[]
  total: string
  /** Paid one time only, with VAT. */
  once: PriceLine[]
  /** All that is charged when the membership is created. */
  first: string
  /** The same as a number, with VAT and without the timbre. */
  firstTotal: number
}

const round3 = (value: number) => Math.round(value * 1000) / 1000
const vatOf = (line: { amountHt: number; vatRate: number }) => round3((line.amountHt * line.vatRate) / 100)

/** An agreed amount; empty, or not a number, keeps the plan's own. */
export const agreedAmount = (typed: string) => (typed.trim() === "" || !Number.isFinite(Number(typed)) ? undefined : Number(typed))

/** A preview: the server works out the real charges, line by line as here. */
export function membershipPrice(
  plan: PlanDto,
  chosen: {
    extras: ExtraDto[]
    discount?: DiscountDto
    /** Agreed for this membership only; undefined keeps the plan's own. */
    priceHt?: number
    deposit?: number
    setupFee?: number
  }
): MembershipPrice {
  const priced = [
    { key: "plan", label: "Plan", amountHt: chosen.priceHt ?? plan.priceHt, vatRate: plan.vatRate },
    ...chosen.extras.map((extra) => ({ key: extra.id, label: extra.name, amountHt: extra.priceHt, vatRate: extra.vatRate })),
  ]
  const cuts = (chosen.discount ? applyDiscount({ ...chosen.discount, planFeeOnly: true }, priced, "plan") : []).map((cut) => ({
    amountHt: cut.discountHt,
    vatRate: priced.find(({ key }) => key === cut.key)?.vatRate ?? 0,
  }))
  const charged = [...priced, ...cuts]
  const vat = charged.reduce((sum, line) => sum + vatOf(line), 0)
  const total = charged.reduce((sum, line) => sum + line.amountHt, 0) + vat

  const lines = priced.map(({ label, amountHt }) => ({ label, amount: formatSum(amountHt) }))
  if (cuts.length > 0) {
    lines.push({ label: `Discount ${chosen.discount?.code}`, amount: formatSum(cuts.reduce((sum, { amountHt }) => sum + amountHt, 0)) })
  }
  if (vat !== 0) lines.push({ label: "VAT", amount: formatSum(vat) })

  // Neither is ever discounted; both carry VAT like any other charge.
  const withVat = (line: { amountHt: number; vatRate: number }) => line.amountHt + vatOf(line)
  const deposit = [
    { amountHt: chosen.deposit ?? plan.deposit, vatRate: plan.vatRate },
    ...chosen.extras.map((extra) => ({ amountHt: extra.deposit, vatRate: extra.vatRate })),
  ].reduce((sum, line) => sum + withVat(line), 0)
  const setupFee = withVat({ amountHt: chosen.setupFee ?? plan.setupFee, vatRate: plan.vatRate })
  const once: PriceLine[] = []
  if (deposit > 0) once.push({ label: "Deposit", amount: formatTtc(deposit) })
  if (setupFee > 0) once.push({ label: "Setup fee", amount: formatTtc(setupFee) })

  const firstTotal = round3(total + deposit + setupFee)
  return { lines, total: formatSum(total), once, first: formatSum(firstTotal), firstTotal }
}

/** What the first bill comes to. Only an invoice has a timbre, and only when there is something to pay. */
export function firstBill(
  { first, firstTotal }: Pick<MembershipPrice, "first" | "firstTotal">,
  { document, paidBy, stampDuty }: { document: SaleDocument; paidBy: DeskMethod | null; stampDuty: number }
) {
  const timbre = document === "invoice" && firstTotal > 0 ? stampDuty : 0
  return {
    lines: [{ label: "First time", amount: first }, ...(timbre > 0 ? [{ label: "Timbre fiscal", amount: formatSum(timbre) }] : [])],
    totalLabel: paidBy ? "To pay now" : "To pay",
    total: formatSum(firstTotal + timbre),
  }
}
