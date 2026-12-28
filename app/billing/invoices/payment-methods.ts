import type { PaymentMethod } from "@/lib/service/HsService"

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "virement", label: "Bank transfer" },
  { value: "card", label: "Card" },
  { value: "check", label: "Check" },
  { value: "withholding", label: "Retenue à la source" },
]

/** What the reference of a payment is called. Tax the client withheld counts only with its certificate. */
export function referenceField(method: PaymentMethod): { label: string; hint: string; required: boolean } {
  return method === "withholding"
    ? { label: "Certificate number", hint: "On the certificate the client gives you.", required: true }
    : { label: "Reference", hint: "The number of the transfer or the receipt.", required: false }
}

/** What the amount starts with. Tax withheld is only a part, so its amount has to be typed. */
function startAmount(method: PaymentMethod, outstanding: number): string {
  return method === "withholding" ? "" : String(outstanding)
}

export interface PaymentFields {
  method: PaymentMethod
  amount: string
  reference: string
}

export const startPayment = (outstanding: number): PaymentFields => ({
  method: "virement",
  amount: startAmount("virement", outstanding),
  reference: "",
})

/** An amount someone typed stays. A transfer's reference never becomes a certificate number, or the other way round. */
export function withMethod(fields: PaymentFields, method: PaymentMethod, outstanding: number): PaymentFields {
  const untouched = fields.amount === startAmount(fields.method, outstanding)
  const sameReference = referenceField(fields.method).label === referenceField(method).label
  return {
    method,
    amount: untouched ? startAmount(method, outstanding) : fields.amount,
    reference: sameReference ? fields.reference : "",
  }
}
