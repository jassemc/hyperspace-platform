import { describe, expect, it } from "vitest"
import { PAYMENT_METHODS, referenceField, startAmount } from "./payment-methods"

describe("referenceField", () => {
  it("asks for the certificate number of a retenue à la source", () => {
    expect(referenceField("withholding")).toMatchObject({ label: "Certificate number", required: true })
  })

  it("leaves the reference of every other payment open", () => {
    for (const { value } of PAYMENT_METHODS.filter(({ value }) => value !== "withholding")) {
      expect(referenceField(value)).toMatchObject({ label: "Reference", required: false })
    }
  })
})

describe("startAmount", () => {
  it("starts from what is left to pay", () => {
    expect(startAmount("virement", 17.85)).toBe("17.85")
  })

  it("stays empty for a retenue à la source, which is only a part", () => {
    expect(startAmount("withholding", 1191)).toBe("")
  })
})

describe("PAYMENT_METHODS", () => {
  it("names a withholding the way the certificate does", () => {
    expect(PAYMENT_METHODS.find(({ value }) => value === "withholding")?.label).toBe("Retenue à la source")
  })
})
