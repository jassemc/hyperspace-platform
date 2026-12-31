import { paidAtOf, type PaymentFields, referenceField } from "@/app/billing/invoices/payment-methods"
import { dayKey } from "@/lib/format"
import type { PaymentListItemDto, PaymentMethod, UpdatePaymentDto } from "@/lib/service/HsService"

/** The API's refusals for correcting or removing a payment or a refund, in the UI's words. */
export const CORRECTION_PROBLEMS: Record<string, string> = {
  payment_locked: "This money was recorded with a receipt. Refund the receipt, or switch it, instead.",
  document_already_reversed: "Something of this invoice was already given back, so its payment cannot be lowered or removed.",
  payment_not_found: "This payment was already removed. Reload the page.",
  payment_exceeds_balance: "This is more than the invoice still needs. Open the invoice to see what is left to pay.",
  refund_exceeds_balance: "This is more than the credit note gives back. Open it to see what is left to give back.",
  withholding_reference_required: "Type the certificate number.",
}

export interface CorrectionFields extends Pick<PaymentFields, "method" | "amount" | "reference"> {
  /** `YYYY-MM-DD` in the zone of the space. */
  day: string
}

export const startCorrection = (payment: PaymentListItemDto, timeZone: string): CorrectionFields => ({
  amount: String(payment.amount),
  method: payment.method,
  reference: payment.reference ?? "",
  day: dayKey(payment.paidAt, timeZone),
})

/**
 * A transfer's reference never becomes a certificate number, or its day the one on the certificate,
 * which decides the month the accountant counts it in. Nor the other way round.
 */
export function withCorrectedMethod(fields: CorrectionFields, method: PaymentMethod, start: CorrectionFields): CorrectionFields {
  if (referenceField(method).label === referenceField(fields.method).label) return { ...fields, method }
  return { ...fields, method, reference: "", day: method === "withholding" ? "" : start.day }
}

/** Only what is different, so the hour of a payment stays when its day does. */
export function changedFields(before: CorrectionFields, after: CorrectionFields): UpdatePaymentDto {
  const reference = after.reference.trim()
  return {
    ...(Number(after.amount) !== Number(before.amount) && { amount: Number(after.amount) }),
    ...(after.method !== before.method && { method: after.method }),
    ...(reference !== before.reference && { reference: reference || null }),
    ...(after.day !== before.day && { paidAt: paidAtOf({ certificateDay: after.day }) }),
  }
}
