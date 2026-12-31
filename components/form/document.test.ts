import { describe, expect, it } from "vitest"
import { currentDocument, documentsFor, methodFor, startDocument } from "./document"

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
  it("is a ticket for a student", () => {
    expect(startDocument(["later", "invoice", "ticket"], true)).toBe("ticket")
  })

  it("is later, or else an invoice, for everybody else", () => {
    expect(startDocument(["later", "invoice", "ticket"], false)).toBe("later")
    expect(startDocument(["invoice", "ticket"], false)).toBe("invoice")
  })

  it("is no ticket for a student when none is offered", () => {
    expect(startDocument(["later", "invoice"], true)).toBe("later")
    expect(startDocument(["invoice"], true)).toBe("invoice")
  })

  it("is the only document offered", () => {
    expect(startDocument(["ticket"], false)).toBe("ticket")
  })
})

describe("currentDocument", () => {
  const person = documentsFor({ customer: "person", total: 100, later: false })

  it("follows the student answer while nothing was chosen by hand", () => {
    expect(currentDocument(null, person, false)).toBe("invoice")
    expect(currentDocument(null, person, true)).toBe("ticket")
  })

  it("keeps a choice made by hand when the student answer arrives late", () => {
    expect(currentDocument("invoice", person, false)).toBe("invoice")
    expect(currentDocument("invoice", person, true)).toBe("invoice")
  })

  it("falls back when the choice is no longer offered", () => {
    const company = documentsFor({ customer: "company", total: 100, later: false })
    expect(currentDocument("ticket", company, false)).toBe("invoice")
    const free = documentsFor({ customer: "person", total: 0, later: true })
    expect(currentDocument("ticket", free, true)).toBe("later")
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
