"use client"

import { useState } from "react"
import { FullNow, useSeats } from "@/app/booking/checkins/visit-hints"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { AnsweredLeads, HasPlanAlready } from "@/app/community/memberships/buyer-records"
import { documentTotals } from "@/app/billing/invoices/invoice-selection"
import { saleTotals } from "@/app/community/memberships/quote-price"
import { priceError } from "@/app/community/memberships/membership-problems"
import { useChosenDiscounts } from "@/app/community/memberships/use-chosen-discounts"
import { useMembershipQuote } from "@/app/community/memberships/use-quote"
import { UnfinishedSale } from "@/app/billing/unfinished-sale"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { NOTHING_TO_PAY, paidNowText } from "@/components/form/document"
import { DiscountsField } from "@/components/form/discounts-field"
import { DocumentChoice } from "@/components/form/document-choice"
import { CheckField, SelectField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { EMAIL_TAKEN, newPersonGap } from "@/components/form/new-person"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useDocumentChoice } from "@/components/form/use-document-choice"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { businessToday, formatHtAsTtc } from "@/lib/format"
import { getListPlans } from "@/lib/service"
import type { PlanDto } from "@/lib/service/HsService"
import { sellPassAction, type SaleState } from "./actions"
import { passesOf } from "./pass-sale"

const PROBLEMS: Record<string, string> = {
  member_email_taken: EMAIL_TAKEN,
  plan_archived: "That pass is no longer sold. Close the form and open it again.",
}

const loadPlans = () => getListPlans({ limit: 100, offset: 0, sort: "ASC", status: "active" })

/** A pass for somebody at the desk: sold, billed, paid and checked in with one save. Mount it only while open. */
export function SellPassForm({
  defaultMemberId,
  defaultMemberName,
  onClose,
}: Readonly<{ defaultMemberId?: string; defaultMemberName?: string; onClose: () => void }>) {
  const [buyer, setBuyer] = useState(() => openingCustomer({ memberId: defaultMemberId, name: defaultMemberName }))
  const [chosen, setChosen] = useState("")
  const [enter, setEnter] = useState(true)
  const { items, failed } = useList<PlanDto>(loadPlans)
  const passes = passesOf(items ?? [])
  const pass = passes.find(({ id }) => id === chosen) ?? passes[0]
  const today = businessToday()
  const seats = useSeats(today)
  const memberId = buyer?.kind === "member" ? buyer.id : undefined
  const discounts = useChosenDiscounts({ plan: pass, firstDay: today, forRooms: false })
  const priced = useMembershipQuote(pass ? { planId: pass.id, startsAt: today, discounts: discounts.given } : null)
  const { document, paidBy, free, choice } = useDocumentChoice({
    payer: buyer,
    total: priced.error ? null : (priced.quote?.dueAtCreationHt ?? null),
    unpaidAllowed: true,
  })
  // Kept here, and closed below, without waiting for the save to settle: it waits for the
  // page behind the form to be redrawn, and on a person's page that could take for ever.
  const [sold, setSold] = useState<SaleState["sold"]>()
  const { save, pending, error, state } = useFormSave<SaleState>({
    action: async (previous, data) => {
      const next = await sellPassAction(previous, data)
      setSold(next.sold)
      if (next.success) onClose()
      return next
    },
    done: `${pass?.name ?? "Pass"} sold to ${buyer?.title ?? "them"}`,
    problems: PROBLEMS,
    fallback: "The pass could not be sold.",
    onClose,
  })

  const refusal = priceError(priced, state.unsure)

  if (sold) {
    return (
      <UnfinishedSale
        title={`${pass?.name ?? "Pass"} sold, but not finished`}
        description="Do not sell it again. Do what is left by hand."
        unfinished={sold.unfinished}
        link={{ href: memberPath(sold.memberId, "invoices"), label: "Open their invoices" }}
        onClose={onClose}
      />
    )
  }

  const plansMessage = failed
    ? "The passes could not be loaded. Close the form and open it again."
    : items === null
      ? "Loading the passes…"
      : passes.length === 0
        ? "No day pass is on sale. It is a plan sold once whose half-days last 1 day."
        : null

  return (
    <FormDialog
      title="Sell a pass"
      onClose={() => !pending && onClose()}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "For", value: buyer?.title },
              { label: "Pass", value: pass?.name },
            ]}
          />
          {pass && !priced.quote && <p className="text-sm text-muted-foreground">{refusal ?? "Working out the price…"}</p>}
          {pass && priced.quote && (
            <SummarySection>
              <div className={priced.settled && !priced.error ? undefined : "opacity-50"}>
                <SummaryPrice {...documentTotals(saleTotals(priced.quote, document))} paid={paidNowText(document, paidBy)} />
              </div>
              {refusal && !discounts.problem && <p className="mt-1 text-sm text-destructive">{refusal}</p>}
            </SummarySection>
          )}
          <SaveBlock
            label={enter ? "Sell and check in" : "Sell"}
            pending={pending}
            missing={chooseFirst([!buyer && "a person", !pass && "a pass"]) ?? newPersonGap(buyer?.person) ?? discounts.problem ?? (priced.settled ? null : "Working out the price…")}
            error={error}
          />
        </>
      }
    >
      <CustomerPicker only="member" addNew value={buyer} onChange={setBuyer} />

      <SelectField name="planId" label="Pass" value={pass?.id ?? ""} onChange={(event) => setChosen(event.target.value)} hint={plansMessage ?? "It starts today."} disabled={passes.length === 0}>
        {passes.map(({ id, name, priceHt, vatRate }) => (
          <option key={id} value={id}>{`${name}, ${formatHtAsTtc(priceHt, vatRate)}`}</option>
        ))}
      </SelectField>
      {memberId && pass && <HasPlanAlready memberId={memberId} planId={pass.id} startsAt={today} />}

      {pass && <DiscountsField {...discounts.field} />}

      {free ? <p>{NOTHING_TO_PAY}</p> : <DocumentChoice {...choice} />}

      {memberId && pass && <AnsweredLeads key={memberId} memberId={memberId} planId={pass.id} />}

      <div className="space-y-3">
        <CheckField name="checkIn" checked={enter} onChange={(event) => setEnter(event.target.checked)}>
          Check them in now
        </CheckField>
        {enter && <FullNow seats={seats} />}
      </div>
    </FormDialog>
  )
}
