"use client"

import { useEffect, useState } from "react"
import { usePaymentDays } from "@/components/form/billing-defaults"
import { CustomerPicker, openingCustomer, type Customer } from "@/components/form/customer-picker"
import { paidNowText } from "@/components/form/document"
import { DocumentChoice } from "@/components/form/document-choice"
import { DayField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { Notice } from "@/components/form/notice"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useDocumentChoice } from "@/components/form/use-document-choice"
import { useFormSave } from "@/components/form/use-form-save"
import { StatusTag } from "@/components/status-tag"
import { Button } from "@/components/ui/button"
import { PricePair } from "@/components/price-pair"
import { businessToday, formatCalendarDate, formatDate } from "@/lib/format"
import { pageResult } from "@/lib/search-params"
import { getListCharges } from "@/lib/service"
import type { ChargeDto } from "@/lib/service/HsService"
import { PAID_NOW_WORDS } from "../tickets/ticket-values"
import { createInvoiceAction, type CreatedState } from "./actions"
import { dueWithoutChoice } from "./due-date"
import { documentTotals, selectionProblem, tickCharge, totalToPay, unfitDocuments } from "./invoice-selection"
import { neededDocument, REFUND_PROBLEMS, refundTag } from "./refund-words"
import { useDocumentQuote } from "./use-document-quote"

const PROBLEMS: Record<string, string> = {
  charges_already_invoiced: "Someone just billed or changed one of these charges. The list is up to date again, so check the amounts.",
  ticket_total_changed: "Someone just changed one of these charges, so the total is another one now. Check it before you take the money.",
  charge_not_found: "One of these charges no longer exists. The list is up to date again.",
  booking_not_billable: "One of these charges is for a booking that is cancelled or not confirmed yet. Untick it.",
  business_settings_incomplete: "The business details under Settings, Business are not filled in yet. An administrator has to do that first.",
  ticket_total_zero: "A receipt cannot be zero. Tick or untick a charge.",
  ...REFUND_PROBLEMS,
}

interface AddInvoiceFormProps {
  /** Opened from a member's or a company's page: it starts on them. */
  defaultMemberId?: string
  defaultCompanyId?: string
  defaultCustomerName?: string
  /** The document it opens on. */
  startsOn?: "invoice" | "ticket"
  isOpen: boolean
  onClose: () => void
}

/** Mount it only while open: it starts from its props once. */
export function AddInvoiceForm(props: Readonly<AddInvoiceFormProps>) {
  return props.isOpen ? <InvoiceForm {...props} /> : null
}

/** What a customer owes that is on no invoice yet. Null while loading. */
function useOpenCharges(customer: Customer | null, reloadOn: unknown) {
  // Kept with the customer it is about, so nobody is shown another's charges.
  const [answer, setAnswer] = useState<{ of: string; charges: ChargeDto[] | null; total: number } | null>(null)
  const id = customer?.id
  const kind = customer?.kind

  useEffect(() => {
    if (!id) return
    let cancelled = false
    getListCharges({
      limit: 100,
      offset: 0,
      sort: "ASC",
      uninvoiced: true,
      memberId: kind === "member" ? id : undefined,
      companyId: kind === "company" ? id : undefined,
    })
      .then((page) => {
        const { results, total } = pageResult<ChargeDto>(page)
        if (!cancelled) setAnswer({ of: id, charges: results, total })
      })
      .catch((error) => {
        console.error("Failed to load the open charges", error)
        if (!cancelled) setAnswer({ of: id, charges: null, total: 0 })
      })
    return () => {
      cancelled = true
    }
  }, [id, kind, reloadOn])

  return answer && answer.of === id ? answer : null
}

function InvoiceForm({ onClose, defaultMemberId, defaultCompanyId, defaultCustomerName, startsOn }: Readonly<AddInvoiceFormProps>) {
  const [customer, setCustomer] = useState(() =>
    openingCustomer({ memberId: defaultMemberId, companyId: defaultCompanyId, name: defaultCustomerName })
  )
  const due = dueWithoutChoice(usePaymentDays(), businessToday())
  const [tickedIds, setTickedIds] = useState<string[]>([])
  const [dueAt, setDueAt] = useState("")
  // Kept here, and closed below, without waiting for the save to settle: it waits for the
  // page behind the form to be redrawn.
  const [answer, setAnswer] = useState<CreatedState>()
  const { save, pending, error, state } = useFormSave<CreatedState>({
    action: async (previous, data) => {
      const next = await createInvoiceAction(previous, data)
      setAnswer(next)
      if (next.success) onClose()
      return next
    },
    done: ({ dueAt: due, ticket }) => (ticket ? "Receipt created" : due ? `Invoice created, to pay by ${formatCalendarDate(due)}` : "Invoice created"),
    problems: PROBLEMS,
    fallback: "The invoice could not be created.",
    onClose,
  })
  const open = useOpenCharges(customer, state)
  const charges = open?.charges ?? []
  const ticked = charges.filter(({ id }) => tickedIds.includes(id))
  const total = totalToPay(ticked)
  const { document, paidBy, choice } = useDocumentChoice({ payer: customer, total: ticked.length > 0 ? total : null, disabled: unfitDocuments(ticked), startsOn })
  // The refund of a receipt stays one at a total of zero too, where no receipt is offered and nothing can be saved.
  const isTicket = (neededDocument(ticked) ?? document) === "ticket"
  const priced = useDocumentQuote(ticked, isTicket ? "ticket" : "invoice")
  const allTicked = charges.length > 0 && ticked.length === charges.length

  const message = () => {
    if (!customer) return "Choose a customer to see what is not billed yet."
    if (!open) return "Loading their charges…"
    if (!open.charges) return "Their charges could not be loaded. Choose the customer again to retry."
    if (charges.length === 0) return "Everything is billed already. There is nothing to put on an invoice or a receipt."
    if (open.total > charges.length) return `These are the first ${charges.length} of ${open.total}. Bill these, then come back for the rest.`
    return null
  }

  return (
    <FormDialog
      title={isTicket ? "New receipt" : "New invoice"}
      // Closed while it saves, nobody would hear that a paid ticket failed.
      onClose={() => (!pending || answer) && onClose()}
      onSubmit={(data) => {
        setAnswer(undefined)
        save(data)
      }}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Customer", value: customer?.title },
              ...(isTicket ? [] : [{ label: "To pay by", value: dueAt ? formatCalendarDate(dueAt) : due.label }]),
            ]}
          />
          {ticked.length > 0 && !priced.quote && <p className="text-sm text-muted-foreground">{priced.error ?? "Working out the price…"}</p>}
          {ticked.length > 0 && priced.quote && (
            <SummarySection>
              <div className={priced.settled && !priced.error ? undefined : "opacity-50"}>
                <SummaryPrice {...documentTotals(priced.quote)} paid={isTicket ? paidNowText(document, paidBy, total < 0) : null} />
              </div>
              {priced.error && <p className="mt-1 text-sm text-destructive">{priced.error}</p>}
            </SummarySection>
          )}
          <SaveBlock
            label={isTicket ? "Create receipt" : "Create invoice"}
            pending={pending}
            missingTone="strong"
            missing={chooseFirst([!customer && "a customer", ticked.length === 0 && "at least one charge"]) ?? selectionProblem(ticked, { document: isTicket ? "ticket" : document, waiting: charges }) ?? (isTicket && !priced.settled ? "Working out the price…" : null)}
            error={error ?? (answer?.unsure ? (answer.error ?? null) : null)}
          />
        </>
      }
    >
      {isTicket && priced.settled && priced.quote && !priced.error && <input type="hidden" name="expectedTotalTtc" value={priced.quote.totalTtc} />}
      <CustomerPicker
        value={customer}
        onChange={(next) => {
          setCustomer(next)
          setTickedIds([])
        }}
      />

      <div role="group" aria-labelledby="invoice-charges">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <p id="invoice-charges" className="text-lg font-bold">Not billed yet</p>
          {charges.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="touch"
              className="text-primary"
              onClick={() => setTickedIds(allTicked ? [] : charges.map(({ id }) => id))}
            >
              {allTicked ? "Untick all" : "Tick all"}
            </Button>
          )}
        </div>
        {charges.length > 0 && (
          <ul className="mt-1 divide-y rounded-lg border">
            {charges.map((charge) => (
              <li key={charge.id}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 px-3.5 py-2 hover:bg-accent has-checked:bg-secondary">
                  <input
                    type="checkbox"
                    name="chargeIds"
                    value={charge.id}
                    checked={tickedIds.includes(charge.id)}
                    onChange={(event) => setTickedIds(tickCharge(charges, tickedIds, charge.id, event.target.checked))}
                    className="size-5 shrink-0 accent-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words font-semibold">{charge.description}</span>
                    <span className="block text-sm text-muted-foreground">{formatDate(charge.createdAt)}</span>
                    {refundTag(charge) && <span className="mt-1 block"><StatusTag tone="waiting">{refundTag(charge)}</StatusTag></span>}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <PricePair ttc={charge.amountHt + charge.vat} ht={charge.amountHt} />
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <p role="status" className="mt-1.5 text-sm text-muted-foreground">{message()}</p>
      </div>

      <DocumentChoice {...choice} payTicketOnly refund={total < 0} />
      {document === "ticket" && total >= 0 && <Notice>{PAID_NOW_WORDS}</Notice>}

      {!isTicket && (
        <DayField
          label="To pay by"
          hint={due.hint}
          className="sm:max-w-xs"
          name="dueAt"
          value={dueAt}
          onChange={setDueAt}
          min={businessToday()}
          placeholder={due.label}
          clearable
        />
      )}
    </FormDialog>
  )
}
