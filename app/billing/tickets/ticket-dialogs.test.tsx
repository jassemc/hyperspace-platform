import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { toast } from "sonner"
import { useStampDuty } from "@/components/form/billing-defaults"
import type { InvoiceDto } from "@/lib/service/HsService"
import { invoiceToTicketAction, refundTicketAction, ticketToInvoiceAction } from "./actions"
import { RefundTicketDialog } from "./refund-ticket-dialog"
import { SwitchToInvoiceDialog } from "./switch-to-invoice-dialog"
import { SwitchToTicketDialog } from "./switch-to-ticket-dialog"

const { router, form } = vi.hoisted(() => ({
  router: { push: vi.fn(), refresh: vi.fn() },
  form: { submit: async () => {}, close: () => {} },
}))
vi.mock("next/navigation", () => ({ useRouter: () => router }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("./actions", () => ({ refundTicketAction: vi.fn(), ticketToInvoiceAction: vi.fn(), invoiceToTicketAction: vi.fn() }))
vi.mock("@/components/form/billing-defaults", () => ({ useStampDuty: vi.fn() }))
// The real dialog needs a browser.
vi.mock("@/components/form/form-dialog", () => ({
  FormDialog: ({ title, description, aside, children, onSubmit, onClose }: Record<string, ReactNode> & { onSubmit: () => Promise<void>; onClose: () => void }) => {
    form.submit = onSubmit
    form.close = onClose
    return <>{title}{description}{children}{aside}</>
  },
}))

const charges = [{ id: "c-1", kind: "plan_fee", description: "Day pass", membershipId: "ms-1" }]
const ticket = { id: "t-1", kind: "ticket", number: "T-2027-0001", status: "paid", totalTtc: 119, stampDuty: 0, charges } as InvoiceDto
const invoice = { ...ticket, id: "i-1", kind: "invoice", number: "HS-2027-0042", status: "sent", totalTtc: 120, stampDuty: 1 } as InvoiceDto
const close = () => {}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useStampDuty).mockReturnValue(1)
})

describe("RefundTicketDialog", () => {
  it("gives back everything, with a link to the pass it leaves as it is", () => {
    const html = renderToStaticMarkup(<RefundTicketDialog ticket={ticket} onClose={close} />)
    expect(html).toContain("This gives back the whole receipt, 119 TND. It does not cancel the pass or the membership.")
    expect(html).toContain('href="/community/memberships/ms-1"')
    expect(html).toContain("Given back by")
    expect(html).not.toContain('name="amount"')
    expect(html).not.toContain("Retenue")
  })
})

describe("SwitchToInvoiceDialog", () => {
  const html = () => renderToStaticMarkup(<SwitchToInvoiceDialog ticket={ticket} onClose={close} />)

  it("shows what is paid and the timbre to collect", () => {
    const shown = html()
    expect(shown).toContain("Switch T-2027-0001 to an invoice?")
    expect(shown).toContain("The receipt keeps its number and is marked as replaced.")
    expect(shown).toMatch(/Already paid.*119 TND.*Timbre to collect now.*1 TND.*Timbre paid by/)
  })

  it("asks nothing without a timbre", () => {
    vi.mocked(useStampDuty).mockReturnValue(0)
    const shown = html()
    expect(shown).toContain("Already paid")
    expect(shown).not.toContain("Timbre")
    expect(shown).not.toContain("<select")
  })

  it("does not say 0 when the timbre could not be loaded, and still asks", () => {
    vi.mocked(useStampDuty).mockReturnValue(undefined)
    const shown = html()
    expect(shown).toContain("could not be loaded")
    expect(shown).toContain("Timbre paid by")
    expect(shown).not.toMatch(/\b0 TND/)
  })
})

describe("SwitchToTicketDialog", () => {
  it("collects the price without the timbre and keeps the number of the invoice", () => {
    const html = renderToStaticMarkup(<SwitchToTicketDialog invoice={invoice} onClose={close} />)
    expect(html).toContain("Switch HS-2027-0042 to a receipt?")
    expect(html).toContain("The invoice keeps its number and is marked as replaced.")
    expect(html).toMatch(/To collect now.*119 TND.*Paid by/)
  })

  it("says that the payment is recorded now, and what to do if they pay later", () => {
    const words = (document: InvoiceDto) => renderToStaticMarkup(<SwitchToTicketDialog invoice={document} onClose={close} />)
    expect(words(invoice)).toContain("A receipt records the payment now. If the customer pays later, keep the invoice and switch it when they pay.")
    expect(words({ ...invoice, number: null, status: "draft" })).toContain("keep the draft and switch it when they pay.")
  })

  it("does not speak of a number on a draft", () => {
    const html = renderToStaticMarkup(<SwitchToTicketDialog invoice={{ ...invoice, number: null, status: "draft" }} onClose={close} />)
    expect(html).toContain("Switch this draft to a receipt?")
    expect(html).not.toContain("keeps its number")
  })
})

describe("after the answer", () => {
  const document = { id: "d-2", number: "T-2027-0002" }
  const onClose = vi.fn()
  const DIALOGS = [
    ["refund", <RefundTicketDialog key="r" ticket={ticket} onClose={onClose} />, refundTicketAction],
    ["to-invoice", <SwitchToInvoiceDialog key="i" ticket={ticket} onClose={onClose} />, ticketToInvoiceAction],
    ["to-ticket", <SwitchToTicketDialog key="t" invoice={invoice} onClose={onClose} />, invoiceToTicketAction],
  ] as const

  const submit = (dialog: ReactNode) => {
    renderToStaticMarkup(dialog)
    return form.submit()
  }

  it.each(DIALOGS)("closes %s without a clear answer, says to look first, and reads the page again", async (_, dialog, action) => {
    for (const answer of [() => Promise.resolve({ success: false, unsure: true }), () => Promise.reject(new Error("offline"))]) {
      vi.clearAllMocks()
      vi.mocked(action).mockImplementation(answer)
      await submit(dialog)
      expect(onClose).toHaveBeenCalledOnce()
      expect(vi.mocked(toast.error).mock.calls[0][0]).toMatch(/^Could not confirm .* before you try again\.$/)
      expect(router.refresh).toHaveBeenCalledOnce()
      expect(router.push).not.toHaveBeenCalled()
      expect(action).toHaveBeenCalledOnce()
    }
  })

  it.each(DIALOGS)("keeps %s open after a refusal, as nothing was saved", async (_, dialog, action) => {
    vi.mocked(action).mockResolvedValue({ success: false, unsure: false, problemType: "business_settings_incomplete" })
    await submit(dialog)
    expect(onClose).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
    form.close()
    expect(onClose).toHaveBeenCalledOnce()
    expect(router.refresh).not.toHaveBeenCalled()
  })

  it.each(["document_replaced", "document_already_reversed", "invoice_already_void", "already_a_ticket", "invoice_has_payments", "invoice_not_found"])(
    "keeps the message of %s open, and reads the page again as it closes",
    async (problemType) => {
      vi.mocked(invoiceToTicketAction).mockResolvedValue({ success: false, unsure: false, problemType })
      await submit(DIALOGS[2][1])
      expect(onClose).not.toHaveBeenCalled()
      form.close()
      expect(onClose).toHaveBeenCalledOnce()
      expect(router.refresh).toHaveBeenCalledOnce()
    },
  )

  it.each(DIALOGS)("does not close %s or send it twice while it saves", async (_, dialog, action) => {
    let answer: (state: { success: boolean; problemType: string }) => void = () => {}
    vi.mocked(action).mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const saving = submit(dialog)
    void form.submit()
    form.close()
    expect(onClose).not.toHaveBeenCalled()
    expect(action).toHaveBeenCalledOnce()
    answer({ success: false, problemType: "business_settings_incomplete" })
    await saving
    form.close()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it.each(DIALOGS.slice(1))("opens the new document after %s", async (_, dialog, action) => {
    vi.mocked(action).mockResolvedValue({ success: true, document })
    await submit(dialog)
    expect(onClose).toHaveBeenCalledOnce()
    expect(router.push).toHaveBeenCalledExactlyOnceWith("/billing/invoices/d-2")
  })

  it("stays on the ticket after a refund, with a way to open the refund ticket", async () => {
    vi.mocked(refundTicketAction).mockResolvedValue({ success: true, document })
    await submit(DIALOGS[0][1])
    expect(onClose).toHaveBeenCalledOnce()
    expect(router.push).not.toHaveBeenCalled()
    const [, options] = vi.mocked(toast.success).mock.calls[0]
    ;(options?.action as unknown as { onClick: () => void }).onClick()
    expect(router.push).toHaveBeenCalledExactlyOnceWith("/billing/invoices/d-2")
  })

  it("sends no way of paying when there is no timbre", async () => {
    vi.mocked(useStampDuty).mockReturnValue(0)
    vi.mocked(ticketToInvoiceAction).mockResolvedValue({ success: true, document })
    await submit(DIALOGS[1][1])
    expect([...vi.mocked(ticketToInvoiceAction).mock.calls[0][1].entries()]).toEqual([["id", "t-1"]])
  })
})
