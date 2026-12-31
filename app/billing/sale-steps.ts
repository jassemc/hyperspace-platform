import { mayBeSaved } from "@/app/billing/invoices/payment-problem"
import { problem } from "@/lib/action-state"

export type SaleStep = "invoice" | "ticket" | "payment" | "check-in"

/** What a sale did not finish, and why. */
export interface Unfinished {
  step: SaleStep
  reason: string
}

const STEPS: Record<SaleStep, string> = {
  invoice: "The invoice was not created, so no payment is recorded.",
  ticket: "The receipt was not made, so no payment is recorded.",
  payment: "The payment was not recorded.",
  "check-in": "They are not checked in.",
}

export const unfinishedText = ({ step, reason }: Unfinished) => `${STEPS[step]} ${reason}`

/** The step that failed with this error. Without a clear answer it may have worked, so staff have to look first. */
export const unfinishedBy = (step: SaleStep, error: unknown): Unfinished => ({
  step,
  reason: mayBeSaved(error) ? "No clear answer came back, so look before you do it by hand." : (problem(error, "Do it by hand.").error ?? ""),
})
