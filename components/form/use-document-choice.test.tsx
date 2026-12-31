import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { DocumentChoice } from "./document-choice"
import { useDocumentChoice } from "./use-document-choice"
import { useIsStudent } from "./use-is-student"

vi.mock("./use-is-student", () => ({ useIsStudent: vi.fn() }))

type Asked = Parameters<typeof useDocumentChoice>[0]
const PERSON = { id: "m-1", kind: "member" } as const
const COMPANY = { id: "co-1", kind: "company" } as const

function Form({ asked }: { asked: Asked }) {
  const { document, paidBy, choice } = useDocumentChoice(asked)
  return <><p>{`Now: ${document}, ${paidBy}`}</p><DocumentChoice {...choice} /></>
}
const draw = (asked: Asked) => renderToStaticMarkup(<Form asked={asked} />)

describe("useDocumentChoice", () => {
  beforeEach(() => vi.mocked(useIsStudent).mockImplementation((id) => id === "m-1"))

  it("starts a student who pays on a ticket", () => {
    expect(draw({ payer: PERSON, total: 100, later: true })).toContain("Now: ticket")
  })

  it("starts a new person on a ticket once they are said to be a student", () => {
    const added = (segment: "" | "student" | "freelancer") => ({ id: "new", kind: "new", person: { fullName: "New Person", phone: "", email: "", segment } }) as const
    expect(draw({ payer: added("student"), total: 100 })).toContain("Now: ticket")
    expect(draw({ payer: added(""), total: 100 })).toContain("Now: invoice")
    expect(draw({ payer: added("freelancer"), total: 100 })).toContain("Now: invoice")
  })

  it("leaves a plan at 0 for later, also for a student", () => {
    const html = draw({ payer: PERSON, total: 0, later: true })
    expect(html).toContain("Now: later")
    expect(html).not.toContain('value="ticket"')
  })

  it("offers a company that pays no ticket, and asks nobody whether it is a student", () => {
    const html = draw({ payer: COMPANY, total: 100, later: true })
    expect(html).toContain("Now: later")
    expect(html).not.toContain('value="ticket"')
    expect(useIsStudent).toHaveBeenCalledWith(undefined)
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
    vi.mocked(useIsStudent).mockReturnValue(false)
    expect(draw({ payer: PERSON, total: -100, disabled: ["invoice"] })).toContain("Now: ticket")
    vi.mocked(useIsStudent).mockReturnValue(true)
    expect(draw({ payer: PERSON, total: -100, disabled: ["ticket"] })).toContain("Now: invoice")
  })
})
