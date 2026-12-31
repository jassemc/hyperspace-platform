import { describe, expect, it } from "vitest"
import {
  autoRenewalTag,
  discardWords,
  DRAFT_PROBLEMS,
  draftProblem,
  invoiceActions,
  invoiceTitle,
} from "./invoice-actions"

// Of a company, which never gets a ticket: the switch has tests of its own.
const invoice = { kind: "invoice", takenBack: { total: 0, waiting: 0 }, companyId: "co-1", replacedBy: null, status: "sent", totalTtc: 238, paid: 0, refunded: 0 } as const
const creditNote = { ...invoice, totalTtc: -47.6 } as const
const personal = { ...invoice, companyId: null } as const
const ticket = { ...personal, kind: "ticket", status: "paid", totalTtc: 119, paid: 119 } as const

describe("what an invoice offers", () => {
  it("is to issue or discard a draft, and nothing else: it has no PDF yet", () => {
    expect(invoiceActions({ ...invoice, status: "draft" }, "admin")).toEqual(["issue", "discard"])
    expect(invoiceActions({ ...creditNote, status: "draft" }, "admin")).toEqual(["issue", "discard"])
  })

  it("is a payment or a void on an issued invoice, never issue or discard", () => {
    expect(invoiceActions(invoice, "admin")).toEqual(["pay", "download", "void"])
    expect(invoiceActions({ ...invoice, paid: 100 }, "admin")).toEqual(["pay", "download", "void"])
  })

  it("is a refund on an issued credit note, and a void until money went back", () => {
    expect(invoiceActions(creditNote, "admin")).toEqual(["refund", "download", "void"])
    expect(invoiceActions({ ...creditNote, refunded: 20 }, "admin")).toEqual(["refund", "download"])
  })

  it("is only the PDF on a paid or a void invoice", () => {
    expect(invoiceActions({ ...invoice, status: "paid", paid: 238 }, "admin")).toEqual(["download"])
    expect(invoiceActions({ ...invoice, status: "void" }, "admin")).toEqual(["download"])
  })
})

describe("what a ticket offers", () => {
  it("is to give it back or make it an invoice, to staff too", () => {
    for (const role of ["admin", "staff", null] as const) {
      expect(invoiceActions(ticket, role)).toEqual(["refund-ticket", "to-invoice", "download"])
    }
  })

  it("is only the PDF on a refund ticket and on a replaced one", () => {
    expect(invoiceActions({ ...ticket, totalTtc: -119, paid: 0, refunded: 119 }, "admin")).toEqual(["download"])
    const replacedBy = { id: "i-2", number: "HS-2027-0042", issuedAt: "2027-01-06" }
    expect(invoiceActions({ ...ticket, status: "void", paid: 0, replacedBy }, "admin")).toEqual(["download"])
  })
})

describe("a document of which something was taken back", () => {
  it.each([{ total: 119, waiting: 0 }, { total: 20, waiting: 0 }, { total: 119, waiting: 119 }])("is not refunded or switched again: %o", (takenBack) => {
    expect(invoiceActions({ ...ticket, takenBack }, "admin")).toEqual(["download"])
    expect(invoiceActions({ ...personal, takenBack }, "admin")).not.toContain("to-ticket")
  })
})

describe("switching to a ticket", () => {
  const draft = { ...personal, status: "draft" } as const

  it("is offered on a draft for a person, to staff too", () => {
    expect(invoiceActions(draft, "staff")).toEqual(["issue", "to-ticket", "discard"])
    expect(invoiceActions(draft, "admin")).toEqual(["issue", "to-ticket", "discard"])
  })

  it("is offered on a sent invoice to an administrator only", () => {
    expect(invoiceActions(personal, "admin")).toEqual(["pay", "to-ticket", "download", "void"])
    expect(invoiceActions(personal, "staff")).toEqual(["pay", "download"])
    expect(invoiceActions(personal, null)).toEqual(["pay", "download"])
  })

  it.each([
    ["a company's draft", { ...draft, companyId: "co-1" }],
    ["a draft over nothing", { ...draft, totalTtc: 0 }],
    ["a draft credit note", { ...draft, totalTtc: -47.6 }],
    ["a company's invoice", invoice],
    ["a credit note", { ...personal, totalTtc: -47.6 }],
    ["an invoice paid in part", { ...personal, paid: 20 }],
    ["a paid invoice", { ...personal, status: "paid", paid: 238 }],
    ["a void invoice", { ...personal, status: "void" }],
  ] as const)("is not offered on %s", (_, document) => {
    expect(invoiceActions(document, "admin")).not.toContain("to-ticket")
  })
})

describe("voiding", () => {
  it("is offered to an administrator only, as the API allows", () => {
    expect(invoiceActions(invoice, "admin")).toContain("void")
    expect(invoiceActions(invoice, "staff")).toEqual(["pay", "download"])
    expect(invoiceActions(creditNote, "staff")).toEqual(["refund", "download"])
  })

  it("is not offered when the role could not be read", () => {
    expect(invoiceActions(invoice, null)).not.toContain("void")
  })

  it("leaves staff everything else: a draft is theirs to issue or discard", () => {
    expect(invoiceActions({ ...invoice, status: "draft" }, "staff")).toEqual(["issue", "discard"])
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
    expect(invoiceTitle({ number: "T-2027-0001" })).toBe("T-2027-0001")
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
