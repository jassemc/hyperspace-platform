"use client"

import { useEffect, useState } from "react"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { UnfinishedSale } from "@/app/billing/unfinished-sale"
import { ExtraTagPicker } from "@/components/extra-tag-picker"
import { useStampDuty } from "@/components/form/billing-defaults"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { documentText } from "@/components/form/document"
import { DocumentChoice } from "@/components/form/document-choice"
import { DayField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { chooseFirst } from "@/components/form/missing"
import { SearchPicker } from "@/components/form/search-picker"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useDocumentChoice } from "@/components/form/use-document-choice"
import { useFormSave } from "@/components/form/use-form-save"
import { businessToday } from "@/lib/format"
import { getListMembers } from "@/lib/service"
import type { MemberDto, PlanDto } from "@/lib/service/HsService"
import { membershipPath } from "./[id]/membership-route"
import { createMembershipAction, type CreatedMembershipState } from "./actions"
import { fullForPlan } from "@/app/booking/checkins/seats"
import { useSeats } from "@/app/booking/checkins/visit-hints"
import { Notice } from "@/components/form/notice"
import { AnsweredLeads, HasPlanAlready } from "./buyer-records"
import { CreditBookings } from "./credit-bookings"
import { membershipCustomer, payerOf } from "./membership-customer"
import { openEnd, runs } from "./membership-dates"
import { agreedAmount as amount, firstBill, membershipPrice } from "./membership-price"
import { MEMBERSHIP_PROBLEMS } from "./membership-problems"
import { useCreditBookings } from "./use-credit-bookings"
import { usePlanDiscounts } from "./use-plan-discounts"
import { usePlanPicker } from "./use-plan-picker"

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
  const [discountId, setDiscountId] = useState("")
  const [startsAt, setStartsAt] = useState(() => businessToday())
  const [endsAt, setEndsAt] = useState("")
  const [agreed, setAgreed] = useState({ priceHt: "", deposit: "", setupFee: "" })
  const discounts = usePlanDiscounts()
  const stampDuty = useStampDuty()
  // Kept here, and closed below, without waiting for the save to settle: it waits for the
  // page behind the form to be redrawn.
  const [made, setMade] = useState<CreatedMembershipState["made"]>()
  const { save, pending, error } = useFormSave<CreatedMembershipState>({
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

  // Extras and discount belong to a plan: one the plan does not have never counts.
  const offered = plan?.extras ?? []
  const extras = offered.filter(({ id }) => extraIds.includes(id))
  const fitting = plan ? discounts.forPlan(plan.id) : []
  const discount = fitting.find(({ id }) => id === discountId)
  const price = plan
    ? membershipPrice(plan, {
        extras,
        discount,
        priceHt: amount(agreed.priceHt),
        deposit: amount(agreed.deposit),
        setupFee: amount(agreed.setupFee),
      })
    : null
  const memberId = customer?.kind === "member" ? customer.id : seatId
  const holder =
    customer && membershipCustomer({ memberId: memberId || undefined, companyId: customer.kind === "company" ? customer.id : undefined, billTo })
  const { memberId: payingMember, companyId: payingCompany } = holder ? payerOf(holder) : {}
  const payer = payingMember
    ? { id: payingMember, kind: "member" as const }
    : payingCompany
      ? { id: payingCompany, kind: "company" as const }
      : null
  const { document, paidBy, choice } = useDocumentChoice({ payer, total: price?.firstTotal ?? 0, later: true, unpaidAllowed: true })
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
    type: "number",
    min: "0",
    step: "0.001",
    inputMode: "decimal" as const,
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

          {customer && plan && (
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
      content: (
        <>
          <SelectField
            name="discountId"
            label="Discount"
            value={discount?.id ?? ""}
            onChange={(event) => setDiscountId(event.target.value)}
            disabled={fitting.length === 0}
            hint={
              discounts.failed
                ? "The discounts could not be loaded. Close the form and open it again to use one."
                : plan && !discounts.loading && fitting.length === 0
                  ? "There is no discount for this plan."
                  : null
            }
          >
            <option value="">{plan ? "No discount" : "Choose a plan first"}</option>
            {fitting.map((item) => (
              <option key={item.id} value={item.id}>{`${item.code}, ${formatDiscountValue(item)}`}</option>
            ))}
          </SelectField>
          <FormSection
            title="Agreed amounts"
            hint="In TND HT, for this membership only. Empty keeps the plan’s own amount; 0 waives it."
          >
            <div className="mt-3 grid gap-5 sm:grid-cols-3">
              <TextField label="Agreed price" placeholder={plan ? String(plan.priceHt) : undefined} {...agree("priceHt")} />
              <TextField label="Deposit" placeholder={plan ? String(plan.deposit) : undefined} {...agree("deposit")} />
              <TextField label="Setup fee" placeholder={plan ? String(plan.setupFee) : undefined} {...agree("setupFee")} />
            </div>
          </FormSection>
        </>
      ),
    },
    {
      value: "payment",
      label: "Payment",
      content: (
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
        link={{ href: membershipPath(made.membershipId), label: "Open the membership" }}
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
              { label: "Payment", value: documentText(document, paidBy) },
            ]}
          />
          {plan && price && (
            <SummarySection>
              <SummaryPrice lines={price.lines} totalLabel={everyTime(plan.cycleMonths)} total={price.total} />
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
          {price && document !== "later" && (
            <SummarySection>
              <SummaryPrice
                {...firstBill(price, { document, paidBy, stampDuty: stampDuty ?? 0 })}
                note={document === "invoice" && stampDuty === undefined && "Without the timbre, which could not be loaded."}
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
