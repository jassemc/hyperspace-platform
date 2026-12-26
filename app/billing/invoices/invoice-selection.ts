import type { ChargeDto } from "@/lib/service/HsService"
import { formatSum } from "@/lib/format"

/** What the ticked charges add up to: the API sums the same per-line amounts. */
export function invoiceTotals(charges: Pick<ChargeDto, "amountHt" | "vat">[]) {
  const net = charges.reduce((sum, { amountHt }) => sum + amountHt, 0)
  const vat = charges.reduce((sum, charge) => sum + charge.vat, 0)
  return {
    lines: [
      { label: `${charges.length} ${charges.length === 1 ? "charge" : "charges"}`, amount: formatSum(net) },
      { label: "VAT", amount: formatSum(vat) },
    ],
    total: formatSum(net + vat),
  }
}
