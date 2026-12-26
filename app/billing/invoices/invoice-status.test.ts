import { describe, expect, it } from "vitest"
import { invoiceTab } from "./invoice-status"

describe("invoiceTab", () => {
  it("asks for overdue invoices by the API's own rule, not by status", () => {
    expect(invoiceTab("overdue")).toEqual({ tab: "overdue", filter: { overdue: true } })
  })

  it("passes a status on", () => {
    expect(invoiceTab("sent")).toEqual({ tab: "sent", filter: { status: "sent" } })
  })

  it("asks for everything when the value is unknown", () => {
    expect(invoiceTab("late")).toEqual({ tab: undefined, filter: { status: undefined } })
  })
})
