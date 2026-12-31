import { recorderName } from "@/app/billing/payments/payment-values"
import { dayKey, formatCalendarDate, formatSum } from "@/lib/format"
import type { PaymentCorrectionDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { PAYMENT_METHODS } from "../payment-methods"

const day = (moment: string) => formatCalendarDate(dayKey(moment, DEFAULT_TIMEZONE))

function line({ action, amount, method, reference, paidAt, correctedAt, correctedBy }: PaymentCorrectionDto): string {
  const label = PAYMENT_METHODS.find(({ value }) => value === method)?.label.toLowerCase()
  const by = recorderName(correctedBy)
  const was = [formatSum(amount), label, reference, day(paidAt)].filter(Boolean).join(", ")
  return `${was}: ${action}${by ? ` by ${by}` : ""} on ${day(correctedAt)}`
}

/** What payments were before someone changed or removed them. Nothing here counts as paid. */
export function CorrectedPayments({ corrections, creditNote }: Readonly<{ corrections: PaymentCorrectionDto[]; creditNote: boolean }>) {
  if (corrections.length === 0) return null
  return (
    <section className="rounded-md border p-6 text-sm">
      <h2 className="font-bold">Corrected {creditNote ? "refunds" : "payments"}</h2>
      <p className="text-muted-foreground">As they were before. They no longer count.</p>
      <ul className="space-y-1 pt-3 tabular-nums">
        {corrections.map((correction) => (
          <li key={correction.id} className="wrap-anywhere">{line(correction)}</li>
        ))}
      </ul>
    </section>
  )
}
