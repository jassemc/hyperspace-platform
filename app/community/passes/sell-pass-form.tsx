"use client"

import { useState } from "react"
import Link from "next/link"
import { FullNow, useSeats } from "@/app/booking/checkins/visit-hints"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { AnsweredLeads, HasPlanAlready } from "@/app/community/memberships/buyer-records"
import { PAYMENT_METHODS } from "@/app/billing/invoices/payment-methods"
import { invoiceTotals } from "@/app/billing/invoices/invoice-selection"
import { useStampDuty } from "@/components/form/billing-defaults"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { CheckField, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { EMAIL_TAKEN, newPersonGap } from "@/components/form/new-person"
import { Notice } from "@/components/form/notice"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { Button } from "@/components/ui/button"
import { businessToday, formatPriceHt } from "@/lib/format"
import { getListPlans } from "@/lib/service"
import type { PlanDto } from "@/lib/service/HsService"
import { sellPassAction, type SaleState } from "./actions"
import { passCharges, passesOf, unfinishedText } from "./pass-sale"

const PROBLEMS: Record<string, string> = {
  member_email_taken: EMAIL_TAKEN,
  plan_archived: "That pass is no longer sold. Close the form and open it again.",
}

const loadPlans = () => getListPlans({ limit: 100, offset: 0, sort: "ASC", status: "active" })

/** A certificate for tax withheld comes with an invoice paid later, not at the desk. */
const AT_THE_DESK = PAYMENT_METHODS.filter(({ value }) => value !== "withholding")

/** A pass for somebody at the desk: sold, invoiced, paid and checked in with one save. Mount it only while open. */
export function SellPassForm({
  defaultMemberId,
  defaultMemberName,
  onClose,
}: Readonly<{ defaultMemberId?: string; defaultMemberName?: string; onClose: () => void }>) {
  const [buyer, setBuyer] = useState(() => openingCustomer({ memberId: defaultMemberId, name: defaultMemberName }))
  const [chosen, setChosen] = useState("")
  const [method, setMethod] = useState("cash")
  const [enter, setEnter] = useState(true)
  const { items, failed } = useList<PlanDto>(loadPlans)
  const passes = passesOf(items ?? [])
  const pass = passes.find(({ id }) => id === chosen) ?? passes[0]
  const today = businessToday()
  const seats = useSeats(today)
  const stampDuty = useStampDuty()
  const memberId = buyer?.kind === "member" ? buyer.id : undefined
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
      <FormDialog
        small
        title={`${pass?.name ?? "Pass"} sold, but not finished`}
        description="Do not sell it again. Do what is left by hand."
        onClose={onClose}
        onSubmit={onClose}
        aside={
          <Button asChild size="touch" className="w-full">
            <Link href={memberPath(sold.memberId)} prefetch={false} onClick={onClose}>
              Open their page
            </Link>
          </Button>
        }
      >
        {sold.unfinished.map((left) => (
          <Notice key={left.step}>{unfinishedText(left)}</Notice>
        ))}
      </FormDialog>
    )
  }

  const plansMessage = failed
    ? "The passes could not be loaded. Close the form and open it again."
    : items === null
      ? "Loading the passes…"
      : passes.length === 0
        ? "No day pass is on sale. It is a plan sold once whose half-days last 1 day."
        : null
  const charges = pass ? passCharges(pass) : []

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
                {...invoiceTotals(charges, stampDuty ?? 0)}
                totalLabel="To pay"
                note={stampDuty === undefined && "Without the timbre, which could not be loaded."}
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
      <CustomerPicker only="member" addNew value={buyer} onChange={setBuyer} />

      <SelectField name="planId" label="Pass" value={pass?.id ?? ""} onChange={(event) => setChosen(event.target.value)} hint={plansMessage ?? "It starts today."} disabled={passes.length === 0}>
        {passes.map(({ id, name, priceHt }) => (
          <option key={id} value={id}>{`${name}, ${formatPriceHt(priceHt)}`}</option>
        ))}
      </SelectField>
      {memberId && pass && <HasPlanAlready memberId={memberId} planId={pass.id} startsAt={today} />}

      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          name="method"
          label="Paid by"
          value={method}
          onChange={(event) => setMethod(event.target.value)}
          hint={method ? "The whole amount, now." : "The invoice stays open."}
        >
          {AT_THE_DESK.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
          <option value="">Not paid yet</option>
        </SelectField>
        {method !== "" && method !== "cash" && <TextField name="reference" label="Reference" hint="The number of the transfer or the receipt." />}
      </div>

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
