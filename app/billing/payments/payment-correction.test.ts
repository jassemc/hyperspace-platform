import { describe, expect, it } from "vitest"
import type { PaymentListItemDto } from "@/lib/service/HsService"
import { changedFields, CORRECTION_PROBLEMS, startCorrection, withCorrectedMethod } from "./payment-correction"

const payment = {
  id: "p-1", kind: "payment", amount: 119, method: "virement", reference: "VIR-1", paidAt: "2027-01-05T23:30:00Z",
} as PaymentListItemDto

describe("the refusals for correcting a payment", () => {
  it("has plain words for each", () => {
    expect(CORRECTION_PROBLEMS.payment_locked).toBe("This money was recorded with a receipt. Refund the receipt, or switch it, instead.")
    expect(CORRECTION_PROBLEMS.document_already_reversed).toBe("Something of this invoice was already given back, so its payment cannot be lowered or removed.")
    for (const code of ["payment_not_found", "payment_exceeds_balance", "refund_exceeds_balance", "withholding_reference_required"]) {
      expect(CORRECTION_PROBLEMS[code]).toMatch(/^[A-Z][^_]*\.$/)
    }
  })
})

describe("changedFields", () => {
  const start = startCorrection(payment, "Africa/Tunis")

  it("starts on the day in the zone of the space", () => {
    expect(start).toEqual({ amount: "119", method: "virement", reference: "VIR-1", day: "2027-01-06" })
  })

  it("sends only what was changed, so the hour of the payment stays", () => {
    expect(changedFields(start, start)).toEqual({})
    expect(changedFields(start, { ...start, amount: "119.0" })).toEqual({})
    expect(changedFields(start, { ...start, amount: "60" })).toEqual({ amount: 60 })
    expect(changedFields(start, { ...start, method: "cash", reference: " " })).toEqual({ method: "cash", reference: null })
  })

  it("sends a new day as its start in the zone of the space", () => {
    expect(changedFields(start, { ...start, day: "2027-01-04" })).toEqual({ paidAt: "2027-01-03T23:00:00.000Z" })
  })
})

describe("withCorrectedMethod", () => {
  const start = startCorrection(payment, "Africa/Tunis")

  it("asks for the day of a certificate, which is not the day of the payment", () => {
    const certificate = withCorrectedMethod(start, "withholding", start)
    expect(certificate).toEqual({ ...start, method: "withholding", reference: "", day: "" })
    expect(withCorrectedMethod(certificate, "card", start)).toEqual({ ...start, method: "card", reference: "" })
  })

  it("keeps reference and day between ordinary ways to pay", () => {
    expect(withCorrectedMethod({ ...start, day: "2027-01-04" }, "check", start)).toEqual({ ...start, method: "check", day: "2027-01-04" })
  })
})
