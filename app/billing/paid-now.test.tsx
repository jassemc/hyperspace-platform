import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { NewMembershipForm } from "@/app/community/memberships/new-membership-form"
import { SellPassForm } from "@/app/community/passes/sell-pass-form"
import type { DocumentAnswers, SaleDocument } from "@/components/form/document"
import { useFormSave } from "@/components/form/use-form-save"
import { createInvoiceAction } from "./invoices/actions"
import { AddInvoiceForm } from "./invoices/add-invoice-form"

const { dialog, plan, staff } = vi.hoisted(() => ({
  staff: { picks: null as SaleDocument | null },
  dialog: { close: () => {}, questions: null as ReactNode },
  plan: {
    id: "p-1", name: "Day pass", kind: "one_off", cycleMonths: null, priceHt: 100, vatRate: 19, deposit: 0, setupFee: 0, extras: [],
    benefits: [{ benefitType: "half_day", expiresAfterDays: 1 }],
  },
}))
vi.mock("next/navigation", () => ({ useRouter: () => ({}) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock("@/lib/service", () => ({}))
vi.mock("./invoices/actions", () => ({ createInvoiceAction: vi.fn() }))
vi.mock("@/lib/locations", () => ({}))
// Nobody clicks here, so the form opens on what staff would have chosen.
vi.mock("@/components/form/document", async (original) => {
  const real = await original<typeof import("@/components/form/document")>()
  return { ...real, startAnswers: (payerId?: string): DocumentAnswers => ({ ...real.startAnswers(payerId), picked: staff.picks }) }
})
vi.mock("@/components/form/use-form-save", () => ({ useFormSave: vi.fn() }))
vi.mock("@/components/form/use-list", () => ({ useList: () => ({ items: [plan], failed: false }) }))
vi.mock("@/app/community/memberships/use-plan-picker", () => ({
  usePlanPicker: () => ({
    plan,
    planId: plan.id,
    picker: { placeholder: "", chosen: null, onChoose: () => {}, onClear: () => {}, term: "", onTermChange: () => {}, options: [], message: null },
  }),
}))
// The price is the server's answer: here what it gives for the plan above.
vi.mock("@/app/community/memberships/use-quote", () => ({
  // Nothing is ticked in New invoice, so there is nothing to price.
  useQuote: () => ({ quote: null, error: null, settled: false }),
  useMembershipQuote: () => ({
    quote: {
      planName: plan.name, discount: null, lines: [{ kind: "plan_fee", description: plan.name, amountHt: 100, vatRate: 19, vat: 19, discountCode: null }],
      cycleListHt: 100, cycleDiscountHt: 0, cycleNetHt: 100, usualNetHt: 100, cycleVat: 19, cycleTtc: 119,
      depositHt: 0, depositTtc: 0, setupFeeHt: 0, setupFeeTtc: 0,
      dueAtCreationHt: 100, dueAtCreationVat: 19, dueAtCreationTtc: 119, stampDuty: 1,
    },
    error: null,
    settled: true,
  }),
}))
// The real dialog needs a browser. Only its summary is drawn: on a phone the questions can be on another tab.
vi.mock("@/components/form/form-dialog", () => ({
  FormDialog: ({ aside, children, onClose }: { aside: ReactNode; children: ReactNode; onClose: () => void }) => {
    dialog.close = onClose
    dialog.questions = children
    return <>{aside}</>
  },
}))

/** The words left in the summary where everything hidden below `lg` is gone. */
const onPhone = (form: ReactNode) =>
  renderToStaticMarkup(form)
    .replace(/<(dl|div) class="hidden [^"]*".*?<\/\1>/g, "")
    .replace(/<[^>]+>/g, " ")

const saving = (pending: boolean) => vi.mocked(useFormSave).mockReturnValue({ save: () => {}, pending, error: null, state: {} })

beforeEach(() => {
  staff.picks = null
  saving(false)
})

describe("the summary on a phone", () => {
  it.each([
    ["New membership", <NewMembershipForm key="m" defaultMemberId="m-1" defaultCustomerName="Test Person" onClose={() => {}} />],
    ["Sell a pass", <SellPassForm key="p" defaultMemberId="m-1" defaultMemberName="Test Person" onClose={() => {}} />],
  ])("says in %s which document is made and how it is paid", (_, form) => {
    staff.picks = "ticket"
    const words = onPhone(form)
    expect(words).toContain("119 TND")
    expect(words).toContain("Receipt, cash. Recorded as paid now.")
  })

  it("speaks of no payment while a membership is billed later", () => {
    expect(onPhone(<NewMembershipForm defaultMemberId="m-1" defaultCustomerName="Test Person" onClose={() => {}} />)).not.toContain("Recorded")
  })

  it("says it for an invoice paid at once", () => {
    expect(onPhone(<SellPassForm defaultMemberId="m-1" defaultMemberName="Test Person" onClose={() => {}} />)).toContain("Invoice, cash. Recorded as paid now.")
  })
})

describe("New invoice", () => {
  it.each(["ticket", "invoice"] as const)("says on a receipt only that the payment is recorded now: %s", (startsOn) => {
    renderToStaticMarkup(<AddInvoiceForm isOpen onClose={() => {}} startsOn={startsOn} />)
    const words = JSON.stringify(dialog.questions)
    expect(words.includes("A receipt records the payment now. If the customer pays later, do not make it yet")).toBe(startsOn === "ticket")
  })

  it("cannot be closed while it saves, or a refusal would be lost", () => {
    const onClose = vi.fn()
    saving(true)
    renderToStaticMarkup(<AddInvoiceForm isOpen onClose={onClose} />)
    dialog.close()
    expect(onClose).not.toHaveBeenCalled()

    saving(false)
    renderToStaticMarkup(<AddInvoiceForm isOpen onClose={onClose} />)
    dialog.close()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it("closes with the answer, not with the page behind it, and stays open after a refusal", async () => {
    const onClose = vi.fn()
    renderToStaticMarkup(<AddInvoiceForm isOpen onClose={onClose} />)
    const { action } = vi.mocked(useFormSave).mock.lastCall![0]
    vi.mocked(createInvoiceAction).mockResolvedValue({ success: false, problemType: "charge_not_found" })
    await action({}, new FormData())
    expect(onClose).not.toHaveBeenCalled()

    vi.mocked(createInvoiceAction).mockResolvedValue({ success: true, ticket: true })
    expect(await action({}, new FormData())).toEqual({ success: true, ticket: true })
    expect(onClose).toHaveBeenCalledOnce()
  })
})
