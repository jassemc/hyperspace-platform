import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { DocumentChoice } from "./document-choice"
import { useDocumentChoice } from "./use-document-choice"

type Asked = Parameters<typeof useDocumentChoice>[0]
const PERSON = { id: "m-1", kind: "member" } as const
const COMPANY = { id: "co-1", kind: "company" } as const

function Form({ asked }: { asked: Asked }) {
  const { document, paidBy, choice } = useDocumentChoice(asked)
  return <><p>{`Now: ${document}, ${paidBy}`}</p><DocumentChoice {...choice} /></>
}
const draw = (asked: Asked) => renderToStaticMarkup(<Form asked={asked} />)

describe("useDocumentChoice", () => {
  it("offers every person a ticket and leaves the choice to staff", () => {
    const html = draw({ payer: PERSON, total: 100, later: true })
    expect(html).toContain("Now: later")
    expect(html).toContain('value="ticket"')
    expect(draw({ payer: PERSON, total: 100 })).toContain("Now: invoice")
  })

  it("leaves a plan at 0 for later", () => {
    const html = draw({ payer: PERSON, total: 0, later: true })
    expect(html).toContain("Now: later")
    expect(html).not.toContain('value="ticket"')
  })

  it("offers a company that pays no ticket", () => {
    const html = draw({ payer: COMPANY, total: 100, later: true })
    expect(html).toContain("Now: later")
    expect(html).not.toContain('value="ticket"')
  })

  it("asks for no payment of an invoice over nothing", () => {
    const html = draw({ payer: PERSON, total: 0, unpaidAllowed: true })
    expect(html).toContain("Now: invoice, null")
    expect(html).not.toContain("Paid by")
  })

  it("asks as usual while the total is not known yet", () => {
    const html = draw({ payer: PERSON, total: null, unpaidAllowed: true })
    expect(html).toContain("Now: invoice, cash")
    expect(html).toContain("Paid by")
  })

  it("starts on the only document the refund lines fit", () => {
    expect(draw({ payer: PERSON, total: -100, disabled: ["invoice"] })).toContain("Now: ticket")
    expect(draw({ payer: PERSON, total: -100, disabled: ["ticket"] })).toContain("Now: invoice")
  })
})
