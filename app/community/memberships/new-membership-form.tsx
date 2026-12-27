"use client"

import { useEffect, useState } from "react"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { ExtraTagPicker } from "@/components/extra-tag-picker"
import { CustomerPicker, openingCustomer } from "@/components/form/customer-picker"
import { DayField, Field, MoreFields, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SearchPicker } from "@/components/form/search-picker"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { cycleWords } from "@/components/record/account"
import type { ActionState } from "@/lib/action-state"
import { businessToday, formatPriceHt } from "@/lib/format"
import { getListMembers, getListPlans } from "@/lib/service"
import type { MemberDto, PlanDto } from "@/lib/service/HsService"
import { createMembershipAction } from "./actions"
import { CreditBookings } from "./credit-bookings"
import { membershipPrice } from "./membership-price"
import { MEMBERSHIP_PROBLEMS } from "./membership-problems"
import { useCreditBookings } from "./use-credit-bookings"
import { usePlanDiscounts } from "./use-plan-discounts"

/** "26 Dec 2026", as the date fields write it. */
const longDate = (day: string) =>
  new Date(`${day}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })

const everyTime = (months: PlanDto["cycleMonths"]) => (!months ? "Price" : months === 1 ? "Every month" : `Every ${months} months`)

/** An agreed amount; empty, or not a number, keeps the plan's own. */
const amount = (typed: string) => (typed.trim() === "" || !Number.isFinite(Number(typed)) ? undefined : Number(typed))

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
  const [plans, setPlans] = useState<PlanDto[] | null>(null)
  const [plansFailed, setPlansFailed] = useState(false)
  const [planTerm, setPlanTerm] = useState("")
  const [planId, setPlanId] = useState("")
  const [extraIds, setExtraIds] = useState<string[]>([])
  const [discountId, setDiscountId] = useState("")
  const [startsAt, setStartsAt] = useState(() => businessToday())
  const [endsAt, setEndsAt] = useState("")
  const [agreed, setAgreed] = useState({ priceHt: "", deposit: "", setupFee: "" })
  const discounts = usePlanDiscounts()
  const { save, pending, error } = useFormSave<ActionState>({
    action: createMembershipAction,
    done: "Membership created",
    problems: MEMBERSHIP_PROBLEMS,
    fallback: "The membership could not be created.",
    onClose,
  })

  useEffect(() => {
    let cancelled = false
    getListPlans({ limit: 100, offset: 0, sort: "ASC", status: "active" })
      .then((page) => !cancelled && setPlans((page.results ?? []) as PlanDto[]))
      .catch((failure) => {
        console.error("Failed to load the plans", failure)
        if (!cancelled) setPlansFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const plan = plans?.find(({ id }) => id === planId)
  const planOption = (item: PlanDto) => ({ id: item.id, title: item.name, detail: `${formatPriceHt(item.priceHt)} ${cycleWords(item.cycleMonths)}` })
  const wanted = planTerm.trim().toLowerCase()
  const planOptions = (plans ?? []).filter(({ name }) => name.toLowerCase().includes(wanted)).map(planOption)
  const planMessage = () => {
    if (plansFailed) return "The plans could not be loaded. Close the form and open it again."
    if (plans === null) return "Loading the plans…"
    if (plans.length === 0) return "No plan is on sale. Plans are added under Billing."
    return planOptions.length === 0 ? `No plan called “${planTerm.trim()}”.` : null
  }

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

  return (
    <FormDialog
      title="New membership"
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Customer", value: customer?.title },
              { label: "Plan", value: plan?.name },
              { label: "Runs", value: startsAt && `${longDate(startsAt)} ${endsAt ? `to ${longDate(endsAt)}` : "until cancelled"}` },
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
                  <div className="flex justify-between gap-4 font-bold">
                    <dt>First time</dt>
                    <dd className="tabular-nums">{price.first}</dd>
                  </div>
                </dl>
              )}
            </SummarySection>
          )}
          <SaveBlock label="Create membership" pending={pending} missing={missing} error={error} />
        </>
      }
    >
      <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2">
        <CustomerPicker
          value={customer}
          onChange={(next) => {
            setCustomer(next)
            setSeatId("")
          }}
        />
        <div className="min-w-0">
          <input type="hidden" name="planId" value={planId} />
          <SearchPicker
            label="Plan"
            placeholder="Name of a plan"
            chosen={plan ? planOption(plan) : null}
            onChoose={({ id }) => {
              setPlanTerm("")
              setPlanId(id)
            }}
            onClear={() => setPlanId("")}
            term={planTerm}
            onTermChange={setPlanTerm}
            options={planOptions}
            message={planMessage()}
          />
        </div>
      </div>

      {customer?.kind === "company" && <CompanySeat key={customer.id} companyId={customer.id} memberId={seatId} onChange={setSeatId} />}

      {offered.length > 0 && (
        <div role="group" aria-labelledby="membership-extras">
          <p id="membership-extras" className="text-lg font-bold">Extras</p>
          <div className="mt-2">
            <ExtraTagPicker extras={offered} value={extraIds} name="extraIds" onChange={setExtraIds} />
          </div>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <DayField label="First day" name="startsAt" value={startsAt} onChange={changeStart} />
        <DayField
          label="Last day"
          hint="Leave it empty to run until it is cancelled."
          name="endsAt"
          value={endsAt}
          onChange={setEndsAt}
          min={startsAt}
          placeholder="Until cancelled"
          clearable
        />
      </div>

      <CreditBookings {...credits} />

      <MoreFields label="Discount, agreed price, name and notes">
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
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField label="Agreed price" placeholder={plan ? String(plan.priceHt) : undefined} {...agree("priceHt")} />
          <TextField label="Deposit" placeholder={plan ? String(plan.deposit) : undefined} {...agree("deposit")} />
          <TextField label="Setup fee" placeholder={plan ? String(plan.setupFee) : undefined} {...agree("setupFee")} />
          <p className="text-sm text-muted-foreground sm:col-span-3">
            In TND before VAT, for this membership only. Empty keeps the plan’s own amount; 0 waives it.
          </p>
        </div>
        <TextField name="name" label="Name" placeholder={plan?.name} hint="For example “Office 3”. Empty uses the name of the plan." />
        <Field id="notes" label="Notes" hint="Only staff see these.">
          <TextArea id="notes" name="notes" />
        </Field>
      </MoreFields>
    </FormDialog>
  )
}

/** A company buys for itself, or a seat for one of its people. Posts `memberId` and `billTo`. */
function CompanySeat({
  companyId,
  memberId,
  onChange,
}: Readonly<{ companyId: string; memberId: string; onChange: (memberId: string) => void }>) {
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
        <SelectField name="billTo" label="Who pays" defaultValue="company">
          <option value="company">The company</option>
          <option value="member">This person</option>
        </SelectField>
      )}
    </div>
  )
}
