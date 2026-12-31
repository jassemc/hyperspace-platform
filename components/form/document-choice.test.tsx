import type { ComponentProps } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { DocumentChoice } from "./document-choice"

const draw = (props: Partial<ComponentProps<typeof DocumentChoice>> = {}) =>
  renderToStaticMarkup(
    <DocumentChoice
      offered={["later", "invoice", "ticket"]}
      value="invoice"
      onChange={() => {}}
      method="cash"
      onMethodChange={() => {}}
      reference=""
      onReferenceChange={() => {}}
      unpaidAllowed
      {...props}
    />
  )

const posted = (html: string) => (html.match(/<input[^>]*name="document"[^>]*>/g) ?? []).filter((input) => !input.includes('type="radio"') || input.includes("checked"))
const paidBy = (html: string) => html.match(/<option[^>]*selected[^>]*>/)?.[0]

describe("DocumentChoice", () => {
  it("posts the document that is ticked", () => {
    const html = draw({ value: "ticket" })
    expect(html).toContain("Receipt")
    expect(posted(html)).toHaveLength(1)
    expect(posted(html)[0]).toContain('value="ticket"')
  })

  it("takes no longer reference than the API does: a pass is sold before it is paid", () => {
    const field = draw({ value: "ticket", method: "virement" }).match(/<input[^>]*name="reference"[^>]*>/)?.[0]
    expect(field).toContain('maxLength="255"')
  })

  it("asks nothing when one document is offered, and still posts it", () => {
    const html = draw({ offered: ["invoice"] })
    expect(html).not.toContain('type="radio"')
    expect(posted(html)).toHaveLength(1)
    expect(posted(html)[0]).toContain('value="invoice"')
    expect(html).toContain('name="method"')
  })

  it("asks for no payment when it is billed later", () => {
    const html = draw({ value: "later", method: "card" })
    expect(html).not.toContain('name="method"')
    expect(html).not.toContain('name="reference"')
  })

  it("leaves an invoice unpaid only where the form allows it", () => {
    expect(draw()).toContain("Not paid yet")
    expect(draw({ unpaidAllowed: false })).not.toContain("Not paid yet")
  })

  it("takes the money of a ticket at once, also after “Not paid yet” on an invoice", () => {
    const html = draw({ value: "ticket", method: "" })
    expect(html).not.toContain("Not paid yet")
    expect(paidBy(html)).toContain('value="cash"')
  })

  it("never offers tax withheld as a way to pay", () => {
    expect(draw({ value: "ticket" })).not.toContain("withholding")
    expect(draw()).not.toContain("withholding")
  })

  it("asks for a reference unless it is cash or not paid", () => {
    expect(draw({ method: "card", reference: "R-1" })).toContain('name="reference"')
    expect(draw({ method: "cash" })).not.toContain('name="reference"')
    expect(draw({ method: "" })).not.toContain('name="reference"')
  })

  it("asks how the money is given back when the total is below zero", () => {
    const html = draw({ value: "ticket", refund: true })
    expect(html).toContain("Given back by")
    expect(html).toContain("The whole amount is given back now.")
    expect(html).not.toContain("Paid by")
  })

  it("shows a document that does not fit, but nobody can choose it", () => {
    const html = draw({ offered: ["invoice", "ticket"], value: "ticket", disabled: ["invoice"] })
    const radio = (value: string) => html.match(new RegExp(`<input[^>]*value="${value}"[^>]*>`))?.[0]
    expect(radio("invoice")).toContain("disabled")
    expect(radio("ticket")).not.toContain("disabled")
    expect(html).toContain("Not possible: the ticked refunds go on a receipt")
    expect(draw({ offered: ["invoice", "ticket"], value: "invoice", disabled: ["ticket"] })).toContain("Not possible: the ticked refunds go on a credit note")
  })

  it("asks for the payment of a ticket only, where the form records none for an invoice", () => {
    expect(draw({ offered: ["invoice"], payTicketOnly: true })).toBe('<input type="hidden" name="document" value="invoice"/>')
    expect(draw({ value: "ticket", payTicketOnly: true })).toContain('name="method"')
  })
})
