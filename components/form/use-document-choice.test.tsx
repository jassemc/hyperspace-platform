import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { DocumentChoice } from "./document-choice"
import { useDocumentChoice } from "./use-document-choice"

type Asked = Parameters<typeof useDocumentChoice>[0]
const PERSON = { id: "m-1" }

function Form({ asked }: { asked: Asked }) {
  const { document, paidBy, choice } = useDocumentChoice(asked)
  return <><p>{`Now: ${document}, ${paidBy}`}</p><DocumentChoice {...choice} /></>
}
const draw = (asked: Asked) => renderToStaticMarkup(<Form asked={asked} />)

describe("useDocumentChoice", () => {
  it("offers a ticket and leaves the choice to staff", () => {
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

  it("offers a ticket before a customer and a price are chosen", () => {
    expect(draw({ payer: null, total: null, later: true })).toContain('value="ticket"')
  })

  it("starts on the document the form was opened for, unless it cannot be made", () => {
    expect(draw({ payer: null, total: null, startsOn: "ticket" })).toContain("Now: ticket, cash")
    expect(draw({ payer: PERSON, total: 100, startsOn: "ticket" })).toContain("Now: ticket, cash")
    expect(draw({ payer: PERSON, total: 0, startsOn: "ticket" })).toContain("Now: invoice")
    expect(draw({ payer: PERSON, total: -100, startsOn: "ticket", disabled: ["ticket"] })).toContain("Now: invoice")
  })

  it("asks for no payment of an invoice over nothing", () => {
    const html = draw({ payer: PERSON, total: 0, unpaidAllowed: true })
    expect(html).toContain("Now: invoice, null")
    expect(html).not.toContain("Paid by")
  })

  it("tells the form when there is nothing to pay", () => {
    const Free = ({ total }: { total: number | null }) => <>{String(useDocumentChoice({ payer: PERSON, total }).free)}</>
    expect([0, null, 12].map((total) => renderToStaticMarkup(<Free total={total} />))).toEqual(["true", "false", "false"])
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
