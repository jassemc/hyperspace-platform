import type { DocumentQuoteDto, MembershipQuoteDto } from "@/lib/service/HsService"
import { formatHt, formatTtc, formatTtcAmount } from "@/lib/format"
import type { DeskMethod, SaleDocument } from "@/components/form/document"

interface PriceLine {
  label: string
  amount: string
}

export interface MembershipPrice {
  /** What the first cycle costs, with VAT. */
  lines: PriceLine[]
  total: string
  /** The total without VAT. */
  ht: string
  /** What is paid once the discounts that end are over, with VAT; null when that is the same. */
  usual: PriceLine | null
  /** Paid one time only, with VAT. */
  once: PriceLine[]
  /** All that is charged when the membership is created. */
  first: string
  /** The same as a number, with VAT and without the timbre. */
  firstTotal: number
  /** What an invoice for it adds on top. */
  stampDuty: number
}

/** An agreed amount; empty, or not a number, keeps the plan's own. */
export const agreedAmount = (typed: string) => (typed.trim() === "" || !Number.isFinite(Number(typed)) ? undefined : Number(typed))

/** Nothing to pay before VAT is nothing to pay: VAT is rounded line by line, which can leave 0.001 over. */
const withoutRest = (quote: MembershipQuoteDto): MembershipQuoteDto =>
  quote.dueAtCreationHt === 0 ? { ...quote, cycleVat: 0, cycleTtc: 0, dueAtCreationVat: 0, dueAtCreationTtc: 0, stampDuty: 0 } : quote

/**
 * The server's quote as the summary shows it. Every figure is the server's: only the
 * labels are made here. The fee lines are the plan, then the extras in the order asked.
 */
export function quotePrice(given: MembershipQuoteDto, extraNames: string[]): MembershipPrice {
  const quote = withoutRest(given)
  const fees = quote.lines.filter(({ kind }) => kind === "plan_fee")
  const lines = fees.map(({ amountHt, vat }, index) => ({ label: index === 0 ? "Plan" : (extraNames[index - 1] ?? "Extra"), amount: formatTtcAmount(amountHt + vat) }))
  for (const { kind, discountCode, amountHt, vat } of quote.lines) {
    if (kind === "discount") lines.push({ label: `Discount ${discountCode}`, amount: formatTtcAmount(amountHt + vat) })
  }

  const once: PriceLine[] = []
  if (quote.depositTtc > 0) once.push({ label: "Deposit", amount: formatTtc(quote.depositTtc) })
  if (quote.setupFeeTtc > 0) once.push({ label: "Setup fee", amount: formatTtc(quote.setupFeeTtc) })

  return {
    lines,
    total: formatTtc(quote.cycleTtc),
    ht: formatHt(quote.cycleNetHt),
    usual: quote.usualNetHt === quote.cycleNetHt ? null : { label: "Then every time", amount: formatTtc(quote.usualNetTtc) },
    once,
    first: formatTtcAmount(quote.dueAtCreationTtc),
    firstTotal: quote.dueAtCreationTtc,
    stampDuty: quote.stampDuty,
  }
}

/** What the first bill comes to. Only an invoice has a timbre, and the quote says how much. */
export function firstBill(
  { first, firstTotal, stampDuty }: Pick<MembershipPrice, "first" | "firstTotal" | "stampDuty">,
  { document, paidBy }: { document: SaleDocument; paidBy: DeskMethod | null }
) {
  const timbre = document === "invoice" ? stampDuty : 0
  return {
    lines: [{ label: "First time", amount: first }, ...(timbre > 0 ? [{ label: "Timbre fiscal", amount: formatTtcAmount(timbre) }] : [])],
    totalLabel: paidBy ? "To pay now" : "To pay",
    total: formatTtcAmount(Math.round((firstTotal + timbre) * 1000) / 1000),
  }
}

/** A sale's quote as the totals of the document made for it. A ticket has no timbre. */
export function saleTotals(given: MembershipQuoteDto, document: SaleDocument): DocumentQuoteDto {
  const quote = withoutRest(given)
  const stampDuty = document === "invoice" ? quote.stampDuty : 0
  return {
    lineCount: quote.lines.length,
    totalHt: quote.dueAtCreationHt,
    totalVat: quote.dueAtCreationVat,
    stampDuty,
    totalTtc: Math.round((quote.dueAtCreationTtc + stampDuty) * 1000) / 1000,
  }
}
