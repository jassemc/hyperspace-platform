import { describe, expect, it } from "vitest"
import { answersFor, currentDocument, documentsFor, documentText, methodFor, paidNowText, startAnswers, startDocument, withMethod } from "./document"

describe("documentsFor", () => {
  it("offers a person everything", () => {
    expect(documentsFor({ customer: "person", total: 100, later: true })).toEqual(["later", "invoice", "ticket"])
    expect(documentsFor({ customer: "person", total: 100, later: false })).toEqual(["invoice", "ticket"])
  })

  it("offers a ticket for a refund too", () => {
    expect(documentsFor({ customer: "person", total: -100, later: false })).toContain("ticket")
  })

  it("never offers a company a ticket", () => {
    expect(documentsFor({ customer: "company", total: 100, later: true })).toEqual(["later", "invoice"])
    expect(documentsFor({ customer: "company", total: 100, later: false })).toEqual(["invoice"])
  })

  it("offers no ticket before a customer is chosen", () => {
    expect(documentsFor({ customer: null, total: 100, later: true })).toEqual(["later", "invoice"])
  })

  it.each([0, 0.1 + 0.2 - 0.3])("offers no ticket for a total of %d", (total) => {
    expect(documentsFor({ customer: "person", total, later: true })).toEqual(["later", "invoice"])
  })
})

describe("startDocument", () => {
  it("is later, or else an invoice", () => {
    expect(startDocument(["later", "invoice", "ticket"])).toBe("later")
    expect(startDocument(["invoice", "ticket"])).toBe("invoice")
  })

  it("is the only document offered", () => {
    expect(startDocument(["ticket"])).toBe("ticket")
  })
})

describe("currentDocument", () => {
  const person = documentsFor({ customer: "person", total: 100, later: false })

  it("is what staff chose", () => {
    expect(currentDocument(null, person)).toBe("invoice")
    expect(currentDocument("ticket", person)).toBe("ticket")
    expect(currentDocument("invoice", person)).toBe("invoice")
  })

  it("falls back when the choice is no longer offered", () => {
    const company = documentsFor({ customer: "company", total: 100, later: false })
    expect(currentDocument("ticket", company)).toBe("invoice")
    const free = documentsFor({ customer: "person", total: 0, later: true })
    expect(currentDocument("ticket", free)).toBe("later")
  })
})

describe("methodFor", () => {
  it("leaves only an invoice unpaid, and only where the form allows it", () => {
    expect(methodFor("", "invoice", true)).toBe("")
    expect(methodFor("", "invoice", false)).toBe("cash")
    expect(methodFor("", "ticket", true)).toBe("cash")
  })

  it("keeps a method that was chosen", () => {
    expect(methodFor("card", "ticket", true)).toBe("card")
    expect(methodFor("card", "invoice", true)).toBe("card")
  })
})

describe("the answers about one payer", () => {
  const offered = documentsFor({ customer: "person", total: 100, later: false })
  const given = { payerId: "m-1", picked: "invoice", method: "card", reference: "R-1" } as const

  it("stay while it is the same payer, also when a new person gets another name", () => {
    expect(answersFor(given, "m-1")).toBe(given)
  })

  it("start again for somebody else, or for nobody", () => {
    expect(answersFor(given, "m-2")).toEqual({ payerId: "m-2", picked: null, method: "cash", reference: "" })
    expect(answersFor(given, undefined)).toEqual(startAnswers())
  })

  it("count “Not paid yet” as an invoice chosen by hand, whatever the form starts on", () => {
    const { picked, method } = withMethod(startAnswers("m-1"), "")
    expect(currentDocument(picked, offered)).toBe("invoice")
    expect(methodFor(method, "invoice", true)).toBe("")
  })

  it("leave the document open when a way of paying is chosen", () => {
    expect(withMethod(startAnswers("m-1"), "card")).toMatchObject({ picked: null, method: "card" })
  })
})

describe("documentText", () => {
  it("says what is made and how it is paid", () => {
    expect(documentText("later", "cash")).toBe("Later")
    expect(documentText("invoice", "")).toBe("Invoice, not paid yet")
    expect(documentText("invoice", null)).toBe("Invoice")
    expect(documentText("ticket", "virement")).toBe("Ticket, bank transfer")
  })
})

describe("paidNowText", () => {
  it("says what is made and that the money is recorded at once", () => {
    expect(paidNowText("ticket", "cash")).toBe("Ticket, cash. Recorded as paid now.")
    expect(paidNowText("invoice", "virement")).toBe("Invoice, bank transfer. Recorded as paid now.")
  })
  it("says given back for a refund", () => {
    expect(paidNowText("ticket", "cash", true)).toBe("Ticket, cash. Recorded as given back now.")
  })
  it("says nothing when no money is recorded", () => {
    expect(paidNowText("later", "cash")).toBeNull()
    expect(paidNowText("invoice", "")).toBeNull()
    expect(paidNowText("invoice", null)).toBeNull()
  })
})
