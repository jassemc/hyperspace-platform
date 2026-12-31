"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { ExtraTagPicker } from "@/components/extra-tag-picker"
import { Choices, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { Notice } from "@/components/form/notice"
import { SearchPicker } from "@/components/form/search-picker"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { longDate } from "@/components/record/account"
import { businessToday, formatHt } from "@/lib/format"
import type { ChangePlanDto, MembershipDto } from "@/lib/service/HsService"
import { changePlanAction } from "./actions"
import { agreedAmount } from "./membership-price"
import { membershipSnapshot } from "./membership-snapshot"
import { BILL_WHAT_GOES_BACK } from "./deposit-return"
import { PLAN_CHANGE_PROBLEMS, planChangeBill, planChangeCredits } from "./plan-change"
import { usePlanChangePreview } from "./use-plan-change-preview"
import { usePlanDiscounts } from "./use-plan-discounts"
import { usePlanPicker } from "./use-plan-picker"

type Start = ChangePlanDto["startsFrom"]

/** Mount it only while open. The figures on the right come from the API, which works out the change without saving it. */
export function ChangePlanForm({ membership, onClose }: Readonly<{ membership: MembershipDto; onClose: () => void }>) {
  const router = useRouter()
  const today = businessToday()
  const { plan, picker } = usePlanPicker({ recurring: true })
  const [startsFrom, setStartsFrom] = useState<Start | "">("")
  const [extraIds, setExtraIds] = useState<string[]>([])
  const [discountId, setDiscountId] = useState("")
  const [agreed, setAgreed] = useState({ priceHt: "", deposit: "" })
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const discounts = usePlanDiscounts()

  // Extras and discount belong to a plan: one the plan does not have never counts.
  const offered = plan?.extras ?? []
  const fitting = plan ? discounts.forPlan(plan.id) : []
  const discount = fitting.find(({ id }) => id === discountId)
  const terms: ChangePlanDto | null =
    plan && startsFrom
      ? {
          planId: plan.id,
          startsFrom,
          extraIds: offered.filter(({ id }) => extraIds.includes(id)).map(({ id }) => id),
          discountId: discount?.id,
          priceHt: agreedAmount(agreed.priceHt),
          deposit: agreedAmount(agreed.deposit),
        }
      : null
  const { state } = usePlanChangePreview(membership.id, terms)
  const change = state?.change
  const refusal = state && !state.success ? (PLAN_CHANGE_PROBLEMS[state.problemType ?? ""] ?? state.error ?? null) : null
  const bill = change ? planChangeBill(change) : null
  const next = membership.nextRenewalAt

  const missing = () => {
    if (!plan) return "Choose a plan."
    if (!startsFrom) return "Choose when the change counts."
    if (!state) return "Working out the change…"
    return refusal
  }

  // Plain state, not a form action: the page behind redraws while this waits, which could lose the answer.
  const submit = async () => {
    if (!terms) return
    setPending(true)
    setError(null)
    try {
      const result = await changePlanAction(membership.id, terms)
      if (result.success && result.change) {
        const { planName, effectiveFrom } = result.change
        toast.success(
          terms.startsFrom === "now" ? `Moved to ${planName}` : `Moves to ${planName} on ${longDate(effectiveFrom, today)}`
        )
        router.refresh()
        onClose()
      } else {
        setError(PLAN_CHANGE_PROBLEMS[result.problemType ?? ""] ?? result.error ?? "The plan could not be changed.")
      }
    } catch {
      setError("No answer came back, so this may or may not be saved. Reload the page before you try again.")
    } finally {
      setPending(false)
    }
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
      title="Change plan"
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Plan now", value: membershipSnapshot(membership).plan?.name },
              { label: "New plan", value: plan?.name },
              { label: "Counts from", value: change && longDate(change.effectiveFrom, today) },
            ]}
          />
          {bill && (
            <SummarySection>
              <SummaryPrice {...bill} />
            </SummarySection>
          )}
          <SaveBlock label="Change plan" pending={pending} missing={missing()} error={error} />
        </>
      }
    >
      <SearchPicker label="New plan" {...picker} />

      <Choices<Start>
        label="When does it count?"
        name="startsFrom"
        value={startsFrom}
        onChange={setStartsFrom}
        className="sm:grid-cols-2"
        options={[
          { value: "now", label: "Now", detail: "The new plan replaces the old one for the whole current period." },
          {
            value: "next_renewal",
            label: "From the next renewal",
            detail: next ? `Nothing changes before ${longDate(next, today)}.` : "This membership has no renewal to come.",
          },
        ]}
      />

      {membership.plannedChange && (
        <Notice>A change to {membership.plannedChange.planName} is already planned. This one replaces it.</Notice>
      )}
      {change?.startsFrom === "now" && change.totalHt < 0 && (
        <Notice warn={false}>
          The current period is already billed. A line of {formatHt(change.totalHt)} is added to Charges. {BILL_WHAT_GOES_BACK}
        </Notice>
      )}
      {change && change.credits.length > 0 && (
        <FormSection title="Credits" hint="What is left of the old plan’s credits is not kept. Credits staff gave stay.">
          <ul className="mt-2 space-y-1">
            {planChangeCredits(change).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </FormSection>
      )}

      {offered.length > 0 && (
        <FormSection title="Extras" hint="Choose them again: extras of the old plan are not kept.">
          <div className="mt-3">
            <ExtraTagPicker extras={offered} value={extraIds} name="extraIds" onChange={setExtraIds} />
          </div>
        </FormSection>
      )}
      {fitting.length > 0 && (
        <SelectField name="discountId" label="Discount" value={discount?.id ?? ""} onChange={(event) => setDiscountId(event.target.value)}>
          <option value="">No discount</option>
          {fitting.map((item) => (
            <option key={item.id} value={item.id}>{`${item.code}, ${formatDiscountValue(item)}`}</option>
          ))}
        </SelectField>
      )}
      <FormSection
        title="Agreed amounts"
        hint="In TND HT, for this membership only. Empty keeps the plan’s own amount. Only what a deposit adds to the one already charged is billed."
      >
        <div className="mt-3 grid gap-5 sm:grid-cols-2">
          <TextField label="Agreed price" placeholder={plan ? String(plan.priceHt) : undefined} {...agree("priceHt")} />
          <TextField label="Deposit" placeholder={plan ? String(plan.deposit) : undefined} {...agree("deposit")} />
        </div>
      </FormSection>
    </FormDialog>
  )
}
