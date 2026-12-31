import type { ChargeDto } from "@/lib/service/HsService"
import { formatSum } from "@/lib/format"

/**
 * What the document will come to. Like the API, an invoice gets a timbre only when
 * there is something to pay. A ticket never has one: give it a `stampDuty` of 0.
 */
export function invoiceTotals(charges: Pick<ChargeDto, "amountHt" | "vat">[], stampDuty: number) {
  const net = charges.reduce((sum, { amountHt }) => sum + amountHt, 0)
  const vat = charges.reduce((sum, charge) => sum + charge.vat, 0)
  const timbre = Math.round((net + vat) * 1000) > 0 ? stampDuty : 0
  return {
    lines: [
      { label: `${charges.length} ${charges.length === 1 ? "charge" : "charges"}`, amount: formatSum(net) },
      { label: "VAT", amount: formatSum(vat) },
      ...(timbre > 0 ? [{ label: "Timbre fiscal", amount: formatSum(timbre) }] : []),
    ],
    total: formatSum(net + vat + timbre),
  }
}
