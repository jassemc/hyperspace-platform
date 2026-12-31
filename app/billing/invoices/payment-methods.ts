import type { PaymentMethod } from "@/lib/service/HsService"
import { wallClockToUtcMs } from "@/lib/slots"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "virement", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "check", label: "Check" },
  { value: "withholding", label: "Retenue à la source" },
]

/** How money is given back. Tax withheld never is. */
export type RefundMethod = Exclude<PaymentMethod, "withholding">
export const REFUND_METHODS = PAYMENT_METHODS.filter(
  (method): method is { value: RefundMethod; label: string } => method.value !== "withholding",
)

/** The longest reference the API takes. A pass is sold before its payment is recorded, so the field stops here. */
export const REFERENCE_LENGTH = 255

/** What the reference of a payment is called. Tax the client withheld counts only with its certificate. */
export function referenceField(method: PaymentMethod): { label: string; hint: string } {
  return method === "withholding"
    ? { label: "Certificate number", hint: "On the certificate the client gives you." }
    : { label: "Reference", hint: "The number of the transfer, check or card slip." }
}

/** What the amount starts with. Tax withheld is only a part, so its amount has to be typed. */
function startAmount(method: PaymentMethod, outstanding: number): string {
  return method === "withholding" ? "" : String(outstanding)
}

export interface PaymentFields {
  method: PaymentMethod
  amount: string
  reference: string
  /** The day on the certificate of a retenue à la source, `YYYY-MM-DD`; empty for every other payment. */
  certificateDay: string
}

export const startPayment = (outstanding: number): PaymentFields => ({
  method: "virement",
  amount: startAmount("virement", outstanding),
  reference: "",
  certificateDay: "",
})

/** An amount someone typed stays. A transfer's reference never becomes a certificate number, or the other way round. */
export function withMethod(fields: PaymentFields, method: PaymentMethod, outstanding: number): PaymentFields {
  const untouched = fields.amount === startAmount(fields.method, outstanding)
  const sameReference = referenceField(fields.method).label === referenceField(method).label
  return {
    method,
    amount: untouched ? startAmount(method, outstanding) : fields.amount,
    reference: sameReference ? fields.reference : "",
    certificateDay: method === "withholding" ? fields.certificateDay : "",
  }
}

/** What a retenue à la source still needs from its certificate; null for every other payment. */
export function missingCertificate({ method, reference, certificateDay }: PaymentFields): string | null {
  if (method !== "withholding") return null
  if (!reference.trim()) return "Type the certificate number."
  return certificateDay ? null : "Choose the date on the certificate."
}

/** The start of that day in Tunis, by which the API sorts it into a month. Undefined means now. */
export const paidAtOf = ({ certificateDay }: Pick<PaymentFields, "certificateDay">): string | undefined =>
  certificateDay ? new Date(wallClockToUtcMs(certificateDay, "00:00", DEFAULT_TIMEZONE)).toISOString() : undefined
