import { describe, expect, it } from "vitest"
import {
  autoRenewalTag,
  discardWords,
  DRAFT_PROBLEMS,
  draftProblem,
  invoiceActions,
  invoiceTitle,
} from "./invoice-actions"

const invoice = { status: "sent", totalTtc: 238, paid: 0, refunded: 0 } as const
const creditNote = { status: "sent", totalTtc: -47.6, paid: 0, refunded: 0 } as const

describe("what an invoice offers", () => {
  it("is to issue or discard a draft, and nothing else: it has no PDF yet", () => {
    expect(invoiceActions({ ...invoice, status: "draft" })).toEqual(["issue", "discard"])
    expect(invoiceActions({ ...creditNote, status: "draft" })).toEqual(["issue", "discard"])
  })

  it("is a payment or a void on an issued invoice, never issue or discard", () => {
    expect(invoiceActions(invoice)).toEqual(["pay", "download", "void"])
    expect(invoiceActions({ ...invoice, paid: 100 })).toEqual(["pay", "download", "void"])
  })

  it("is a refund on an issued credit note, and a void until money went back", () => {
    expect(invoiceActions(creditNote)).toEqual(["refund", "download", "void"])
    expect(invoiceActions({ ...creditNote, refunded: 20 })).toEqual(["refund", "download"])
  })

  it("is only the PDF on a paid or a void invoice", () => {
    expect(invoiceActions({ ...invoice, status: "paid", paid: 238 })).toEqual(["download"])
    expect(invoiceActions({ ...invoice, status: "void" })).toEqual(["download"])
  })
})

describe("the automatic renewal tag", () => {
  it("is on an invoice the automatic renewal prepared, draft or issued", () => {
    expect(autoRenewalTag({ autoRenewal: true })).toBe("Automatic renewal")
    expect(autoRenewalTag({ autoRenewal: false })).toBeNull()
  })
})

describe("invoiceTitle", () => {
  it("is the number, or says it is a draft", () => {
    expect(invoiceTitle({ number: "HS-2026-0042" })).toBe("HS-2026-0042")
    expect(invoiceTitle({ number: null })).toBe("Draft invoice")
  })
})

describe("discardWords", () => {
  it("says the lines go back to the uninvoiced charges", () => {
    expect(discardWords({ autoRenewal: false })).toBe("Its lines go back to the uninvoiced charges.")
  })

  it("adds that the renewal stays for a draft of the automatic renewal", () => {
    expect(discardWords({ autoRenewal: true })).toMatch(/^Its lines go back to the uninvoiced charges\. The renewal itself stays.*still have to be invoiced\.$/)
  })
})

describe("a refused issue or discard", () => {
  it.each(["business_settings_incomplete", "invoice_not_draft", "no_charges_to_invoice"])("has plain words for %s", (code) =>
    expect(DRAFT_PROBLEMS[code]).toMatch(/^[A-Z].*\.$/),
  )

  it("sends an administrator to the business details when they are missing", () => {
    const { message, link } = draftProblem({ problemType: "business_settings_incomplete", error: "Fill in the business settings first: tax id" }, "x")
    expect(message).toMatch(/administrator.*Settings, Business/)
    expect(link).toEqual({ href: "/settings/business", label: "Open Settings, Business" })
  })

  it("gives the reason of the API for the rest, or the fallback", () => {
    expect(draftProblem({ problemType: "other", error: "Something else" }, "x")).toEqual({ message: "Something else", link: undefined })
    expect(draftProblem({}, "The draft could not be issued.")).toEqual({ message: "The draft could not be issued.", link: undefined })
  })
})
