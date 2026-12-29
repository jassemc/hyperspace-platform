import { describe, expect, it } from "vitest"
import { missingCertificate, paidAtOf, PAYMENT_METHODS, referenceField, startPayment, withMethod } from "./payment-methods"

describe("referenceField", () => {
  it("asks for the certificate number of a retenue à la source", () => {
    expect(referenceField("withholding")).toMatchObject({ label: "Certificate number" })
  })

  it("leaves the reference of every other payment open", () => {
    for (const { value } of PAYMENT_METHODS.filter(({ value }) => value !== "withholding")) {
      expect(referenceField(value)).toMatchObject({ label: "Reference" })
    }
  })
})

describe("withMethod", () => {
  const start = startPayment(1191)

  it("starts from what is left to pay", () => {
    expect(start).toEqual({ method: "virement", amount: "1191", reference: "", certificateDay: "" })
  })

  it("empties the amount for a retenue à la source, and brings it back", () => {
    const withheld = withMethod(start, "withholding", 1191)
    expect(withheld.amount).toBe("")
    expect(withMethod(withheld, "cash", 1191).amount).toBe("1191")
  })

  it("keeps an amount that was typed", () => {
    expect(withMethod({ ...start, amount: "17.85" }, "withholding", 1191).amount).toBe("17.85")
  })

  it("does not take a transfer's reference for a certificate number", () => {
    const transfer = { ...start, reference: "VIR-4471" }
    expect(withMethod(transfer, "withholding", 1191).reference).toBe("")
    expect(withMethod(transfer, "check", 1191).reference).toBe("VIR-4471")
  })
})

describe("the certificate of a retenue à la source", () => {
  const withheld = { ...startPayment(1191), method: "withholding" as const, reference: "RS-1", certificateDay: "2026-12-31" }

  it("needs its number and its date", () => {
    expect(missingCertificate({ ...withheld, reference: " " })).toBe("Type the certificate number.")
    expect(missingCertificate({ ...withheld, certificateDay: "" })).toBe("Choose the date on the certificate.")
    expect(missingCertificate(withheld)).toBeNull()
    expect(missingCertificate(startPayment(1191))).toBeNull()
  })

  it("counts from the start of its day in Tunis, so it lands in its own month and year", () => {
    expect(paidAtOf(withheld)).toBe("2026-12-30T23:00:00.000Z")
  })

  it("never dates another payment", () => {
    expect(paidAtOf(startPayment(1191))).toBeUndefined()
    expect(paidAtOf(withMethod(withheld, "cash", 1191))).toBeUndefined()
  })
})

describe("PAYMENT_METHODS", () => {
  it("names a withholding the way the certificate does", () => {
    expect(PAYMENT_METHODS.find(({ value }) => value === "withholding")?.label).toBe("Retenue à la source")
  })
})
