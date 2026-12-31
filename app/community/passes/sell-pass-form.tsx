"use client"

import { useState } from "react"
import { FullNow, useSeats } from "@/app/booking/checkins/visit-hints"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { AnsweredLeads, HasPlanAlready } from "@/app/community/memberships/buyer-records"
import { invoiceTotals, totalOf } from "@/app/billing/invoices/invoice-selection"
import { UnfinishedSale } from "@/app/billing/unfinished-sale"
import { useStampDuty } from "@/components/form/billing-defaults"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { paidNowText } from "@/components/form/document"
import { DocumentChoice } from "@/components/form/document-choice"
import { CheckField, SelectField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { EMAIL_TAKEN, newPersonGap } from "@/components/form/new-person"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useDocumentChoice } from "@/components/form/use-document-choice"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { businessToday, formatPriceHt } from "@/lib/format"
import { getListPlans } from "@/lib/service"
import type { PlanDto } from "@/lib/service/HsService"
import { sellPassAction, type SaleState } from "./actions"
import { passCharges, passesOf } from "./pass-sale"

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
  const stampDuty = useStampDuty()
  const memberId = buyer?.kind === "member" ? buyer.id : undefined
  const charges = pass ? passCharges(pass) : []
  const { document, paidBy, choice } = useDocumentChoice({
    payer: buyer,
    total: pass ? totalOf(charges) : null,
    unpaidAllowed: true,
  })
  const timbre = document === "ticket" ? 0 : stampDuty
  // Kept here, and closed below, without waiting for the save to settle: it waits for the
  // page behind the form to be redrawn, and on a person's page that could take for ever.
  const [sold, setSold] = useState<SaleState["sold"]>()
  const { save, pending, error } = useFormSave<SaleState>({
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
          {pass && (
            <SummarySection>
              <SummaryPrice
                {...invoiceTotals(charges, timbre ?? 0)}
                paid={paidNowText(document, paidBy)}
                note={timbre === undefined && "Without the timbre, which could not be loaded."}
              />
            </SummarySection>
          )}
          <SaveBlock
            label={enter ? "Sell and check in" : "Sell"}
            pending={pending}
            missing={chooseFirst([!buyer && "a person", !pass && "a pass"]) ?? newPersonGap(buyer?.person)}
            error={error}
          />
        </>
      }
    >
      <CustomerPicker only="member" addNew askSegment value={buyer} onChange={setBuyer} />

      <SelectField name="planId" label="Pass" value={pass?.id ?? ""} onChange={(event) => setChosen(event.target.value)} hint={plansMessage ?? "It starts today."} disabled={passes.length === 0}>
        {passes.map(({ id, name, priceHt }) => (
          <option key={id} value={id}>{`${name}, ${formatPriceHt(priceHt)}`}</option>
        ))}
      </SelectField>
      {memberId && pass && <HasPlanAlready memberId={memberId} planId={pass.id} startsAt={today} />}

      <DocumentChoice {...choice} />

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
