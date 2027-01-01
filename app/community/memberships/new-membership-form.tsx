"use client"

import { useEffect, useState } from "react"
import { UnfinishedSale } from "@/app/billing/unfinished-sale"
import { ExtraTagPicker } from "@/components/extra-tag-picker"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { documentText, NOTHING_TO_PAY, paidNowText } from "@/components/form/document"
import { DiscountsField } from "@/components/form/discounts-field"
import { DocumentChoice } from "@/components/form/document-choice"
import { DayField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { HtField } from "@/components/form/price-fields"
import { FormSection } from "@/components/form/form-section"
import { chooseFirst } from "@/components/form/missing"
import { newPersonGap } from "@/components/form/new-person"
import { SearchPicker } from "@/components/form/search-picker"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useDocumentChoice } from "@/components/form/use-document-choice"
import { useFormSave } from "@/components/form/use-form-save"
import { businessToday } from "@/lib/format"
import { getListMembers } from "@/lib/service"
import type { MemberDto, PlanDto } from "@/lib/service/HsService"
import { createMembershipAction, type CreatedMembershipState } from "./actions"
import { fullForPlan } from "@/app/booking/checkins/seats"
import { useSeats } from "@/app/booking/checkins/visit-hints"
import { Notice } from "@/components/form/notice"
import { AutoRenewField, autoRenewFact } from "./auto-renew-field"
import { AnsweredLeads, HasPlanAlready } from "./buyer-records"
import { CreditBookings } from "./credit-bookings"
import { membershipPayer, payerInvoicesPath } from "./membership-customer"
import { openEnd, runs } from "./membership-dates"
import { agreedAmount as amount, firstBill, quotePrice } from "./quote-price"
import { useMembershipQuote } from "./use-quote"
import { MEMBERSHIP_PROBLEMS, priceError } from "./membership-problems"
import { useChosenDiscounts } from "./use-chosen-discounts"
import { useCreditBookings } from "./use-credit-bookings"
import { usePlanPicker } from "./use-plan-picker"

const firstTime = (months: PlanDto["cycleMonths"]) => (!months ? "Price" : months === 1 ? "First month" : `First ${months} months`)
const everyTime = (months: PlanDto["cycleMonths"]) => (!months ? "Price" : months === 1 ? "Every month" : `Every ${months} months`)

export function NewMembershipForm({
  defaultMemberId,
  defaultCompanyId,
  defaultCustomerName,
  onClose,
}: Readonly<{ defaultMemberId?: string; defaultCompanyId?: string; defaultCustomerName?: string; onClose: () => void }>) {
  const [customer, setCustomer] = useState(() =>
    openingCustomer({ memberId: defaultMemberId, companyId: defaultCompanyId, name: defaultCustomerName })
  )
  // Who in the company uses it; empty is the whole company.
  const [seatId, setSeatId] = useState("")
  const [billTo, setBillTo] = useState<BillTo>("company")
  const { plan, planId, picker } = usePlanPicker()
  const [extraIds, setExtraIds] = useState<string[]>([])
  const [startsAt, setStartsAt] = useState(() => businessToday())
  const [endsAt, setEndsAt] = useState("")
  const [autoRenew, setAutoRenew] = useState(true)
  const [agreed, setAgreed] = useState({ priceHt: "", deposit: "", setupFee: "" })
  const discounts = useChosenDiscounts({ plan, firstDay: startsAt })
  // Kept here, and closed below, without waiting for the save to settle: it waits for the
  // page behind the form to be redrawn.
  const [made, setMade] = useState<CreatedMembershipState["made"]>()
  const { save, pending, error, state } = useFormSave<CreatedMembershipState>({
    action: async (previous, data) => {
      const next = await createMembershipAction(previous, data)
      setMade(next.made)
      if (next.success) onClose()
      return next
    },
    done: "Membership created",
    problems: MEMBERSHIP_PROBLEMS,
    fallback: "The membership could not be created.",
    onClose,
  })

  // Extras belong to a plan: one the plan does not have never counts.
  const offered = plan?.extras ?? []
  const extras = offered.filter(({ id }) => extraIds.includes(id))
  const priced = useMembershipQuote(
    plan && startsAt
      ? {
          planId: plan.id,
          startsAt,
          extraIds: extras.map(({ id }) => id),
          discounts: discounts.given,
          priceHt: amount(agreed.priceHt),
          deposit: amount(agreed.deposit),
          setupFee: amount(agreed.setupFee),
        }
      : null
  )
  const refusal = priceError(priced, state.unsure)
  const price = priced.quote ? quotePrice(priced.quote, extras.map(({ name }) => name)) : null
  const memberId = customer?.kind === "member" ? customer.id : seatId
  const payer = membershipPayer({ customer, seatId, billTo })
  const { document, paidBy, free, choice } = useDocumentChoice({ payer, total: priced.error ? null : (priced.quote?.dueAtCreationHt ?? null), later: true, unpaidAllowed: true })
  const seats = useSeats(startsAt)
  const full = plan && seats ? fullForPlan(plan, seats, startsAt === businessToday()) : null
  const once = plan?.kind === "one_off"
  const credits = useCreditBookings(
    customer && memberId && plan && startsAt
      ? {
          memberId,
          companyId: customer.kind === "company" ? customer.id : undefined,
          planId: plan.id,
          startsAt,
          endsAt: endsAt || undefined,
          extraIds: extras.map(({ id }) => id),
        }
      : null
  )
  const missing =
    chooseFirst([!customer && "a customer", !plan && "a plan", !startsAt && "a first day"]) ??
    newPersonGap(customer?.person) ??
    discounts.problem ??
    // The price decides whether there is something to pay.
    (priced.settled ? null : "Working out the price…") ??
    (credits.checking ? "Checking their bookings…" : null)
  const chooseSeat = (id: string) => {
    setSeatId(id)
    // The whole company pays for itself, and the next person starts there too.
    if (!id) setBillTo("company")
  }
  const changeStart = (day: string) => {
    setStartsAt(day)
    if (endsAt && endsAt < day) setEndsAt("")
  }
  const agree = (field: keyof typeof agreed) => ({
    name: field,
    value: agreed[field],
    onChange: (event: { target: { value: string } }) => setAgreed({ ...agreed, [field]: event.target.value }),
  })

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
            <CustomerPicker
              addNew
              value={customer}
              onChange={(next) => {
                setCustomer(next)
                chooseSeat("")
              }}
            />
            <div className="min-w-0">
              <input type="hidden" name="planId" value={planId} />
              <SearchPicker label="Plan" {...picker} />
            </div>
          </div>

          {customer?.kind === "company" && <CompanySeat key={customer.id} companyId={customer.id} memberId={seatId} onChange={chooseSeat} billTo={billTo} onBillTo={setBillTo} />}

          {customer && !customer.person && plan && (
            <HasPlanAlready
              memberId={memberId || undefined}
              companyId={memberId ? undefined : customer.id}
              planId={plan.id}
              startsAt={startsAt}
            />
          )}

          {full && <Notice>{full} You can still sell it.</Notice>}

          <div className="grid gap-5 sm:grid-cols-2">
            <DayField label="First day" name="startsAt" value={startsAt} onChange={changeStart} />
            <DayField
              label="Last day"
              name="endsAt"
              value={endsAt}
              onChange={setEndsAt}
              min={startsAt}
              {...openEnd(once)}
              clearable
            />
          </div>

          {plan && !once && <AutoRenewField value={autoRenew} onChange={setAutoRenew} />}

          {memberId && plan && <AnsweredLeads key={memberId} memberId={memberId} planId={plan.id} />}
          <CreditBookings {...credits} />
        </>
      ),
    },
    {
      value: "extras",
      label: "Extras",
      ticked: extras.length,
      content: (
        <FormSection
          title="Extras"
          hint="They are paid together with the plan."
          message={!plan ? "Choose a plan first." : offered.length === 0 ? "This plan has no extras." : null}
        >
          {offered.length > 0 && (
            <div className="mt-3">
              <ExtraTagPicker extras={offered} value={extraIds} name="extraIds" onChange={setExtraIds} />
            </div>
          )}
        </FormSection>
      ),
    },
    {
      value: "price",
      label: "Price",
      ticked: discounts.given.length,
      content: (
        <>
          <DiscountsField {...discounts.field} hint="Extras, deposit and setup fee are never reduced." />
          <FormSection
            title="Agreed amounts"
            hint="In TND HT, for this membership only. Empty keeps the plan’s own amount; 0 waives it."
          >
            <div className="mt-3 grid gap-5 sm:grid-cols-3">
              <HtField label="Agreed price" vatRate={plan ? plan.vatRate : null} usual={plan?.priceHt} {...agree("priceHt")} />
              <HtField label="Deposit" vatRate={plan ? plan.vatRate : null} usual={plan?.deposit} {...agree("deposit")} />
              <HtField label="Setup fee" vatRate={plan ? plan.vatRate : null} usual={plan?.setupFee} {...agree("setupFee")} />
            </div>
          </FormSection>
        </>
      ),
    },
    {
      value: "payment",
      label: "Payment",
      content: free ? (
        <p>{NOTHING_TO_PAY}</p>
      ) : (
        <>
          <DocumentChoice {...choice} />
          {document === "later" && (
            <p className="text-sm text-muted-foreground">The charges wait under “Ready to invoice” on Today.</p>
          )}
        </>
      ),
    },
    {
      value: "notes",
      label: "Name and notes",
      content: (
        <>
          <TextField name="name" label="Name" placeholder={plan?.name} hint="For example “Office 3”. Empty uses the name of the plan." />
          <Field id="notes" label="Notes" hint="Only staff see these.">
            <TextArea id="notes" name="notes" rows={6} />
          </Field>
        </>
      ),
    },
  ]

  if (made) {
    return (
      <UnfinishedSale
        title="Membership created, but not finished"
        description="Do not create it again. Do what is left by hand."
        unfinished={made.unfinished}
        link={{ href: payerInvoicesPath(made), label: "Open their invoices" }}
        onClose={onClose}
      />
    )
  }

  return (
    <FormDialog
      tabs={tabs}
      title="New membership"
      // Closed while it saves, nobody would hear that the billing failed.
      onClose={() => !pending && onClose()}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Customer", value: customer?.title },
              { label: "Plan", value: plan?.name },
              { label: "Runs", value: runs(startsAt, endsAt, once) },
              ...(plan && !once ? [autoRenewFact(autoRenew)] : []),
              { label: "Payment", value: free ? "Nothing to pay" : documentText(document, paidBy) },
            ]}
          />
          {plan && !price && <p className="text-sm text-muted-foreground">{refusal ?? "Working out the price…"}</p>}
          {plan && price && (
            <SummarySection>
              <div className={priced.settled && !priced.error ? undefined : "opacity-50"}>
                <SummaryPrice
                  lines={price.lines}
                  totalLabel={(price.usual ? firstTime : everyTime)(plan.cycleMonths)}
                  total={price.total}
                  ht={price.ht}
                  then={price.usual}
                />
              </div>
              {refusal && !discounts.problem && <p className="mt-1 text-sm text-destructive">{refusal}</p>}
              {price.once.length > 0 && (
                <dl className="mt-3 space-y-1.5 text-sm">
                  {price.once.map((line) => (
                    <div key={line.label} className="hidden justify-between gap-4 lg:flex">
                      <dt>{line.label}</dt>
                      <dd className="tabular-nums">{line.amount}</dd>
                    </div>
                  ))}
                  {document === "later" && (
                    <div className="flex justify-between gap-4 font-bold">
                      <dt>First time</dt>
                      <dd className="tabular-nums">{price.first}</dd>
                    </div>
                  )}
                </dl>
              )}
            </SummarySection>
          )}
          {price && !free && document !== "later" && (
            <SummarySection>
              <SummaryPrice
                {...firstBill(price, { document, paidBy })}
                paid={paidNowText(document, paidBy)}
              />
            </SummarySection>
          )}
          <SaveBlock label="Create membership" pending={pending} missing={missing} error={error} />
        </>
      }
    />
  )
}

type BillTo = "company" | "member"

/** A company buys for itself, or a seat for one of its people. Posts `memberId` and `billTo`. */
function CompanySeat({
  companyId,
  memberId,
  onChange,
  billTo,
  onBillTo,
}: Readonly<{
  companyId: string
  memberId: string
  onChange: (memberId: string) => void
  billTo: BillTo
  onBillTo: (billTo: BillTo) => void
}>) {
  const [people, setPeople] = useState<MemberDto[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    getListMembers({ limit: 100, offset: 0, sort: "ASC", companyId })
      .then((page) => !cancelled && setPeople((page.results ?? []) as MemberDto[]))
      .catch((failure) => {
        console.error("Failed to load the people of the company", failure)
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [companyId])

  const hint = () => {
    if (failed) return "The people of this company could not be loaded, so only the company itself can be chosen."
    if (people?.length === 0) return "Nobody is listed under this company yet. Its credits are shared by everyone who joins it."
    return memberId ? "Only this person uses it." : "Everyone in the company shares its credits."
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <SelectField name="memberId" label="Who uses it" value={memberId} onChange={(event) => onChange(event.target.value)} hint={hint()}>
        <option value="">The whole company</option>
        {people?.map(({ id, fullName }) => (
          <option key={id} value={id}>{fullName}</option>
        ))}
      </SelectField>
      {memberId && (
        <SelectField name="billTo" label="Who pays" value={billTo} onChange={(event) => onBillTo(event.target.value as BillTo)}>
          <option value="company">The company</option>
          <option value="member">This person</option>
        </SelectField>
      )}
    </div>
  )
}
