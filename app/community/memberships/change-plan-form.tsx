"use client"

import { useCallback, useState } from "react"
import { ExtraTagPicker } from "@/components/extra-tag-picker"
import { DiscountsField } from "@/components/form/discounts-field"
import { TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { FormSection } from "@/components/form/form-section"
import { SearchPicker } from "@/components/form/search-picker"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { useList } from "@/components/form/use-list"
import { longDate } from "@/components/record/account"
import { businessToday } from "@/lib/format"
import { getMembership } from "@/lib/service"
import type { ChangePlanDto, MembershipDto } from "@/lib/service/HsService"
import { changePlanAction, previewPlanChangeAction } from "./actions"
import { ChangeNotices, ChangeStart, type Start } from "./change-start"
import { HeldDiscounts } from "./held-discounts"
import { agreedAmount } from "./quote-price"
import { membershipSnapshot } from "./membership-snapshot"
import { heldDiscounts, keptBeside, planChangeCredits } from "./plan-change"
import { useChosenDiscounts } from "./use-chosen-discounts"
import { usePlanPicker } from "./use-plan-picker"
import { useTermsChange } from "./use-terms-change"

/** The membership with what is on its current bill only, which a list leaves out. */
function useWithBill(membership: MembershipDto) {
  const { id, runningBillDiscounts } = membership
  const load = useCallback(async () => ({ results: [await getMembership(id)] }), [id])
  const { items, failed } = useList<MembershipDto>(runningBillDiscounts ? null : load)
  return { whole: items?.[0] ?? membership, loading: !runningBillDiscounts && !items && !failed, failed }
}

/** Mount it only while open. The figures on the right come from the API, which works out the change without saving it. */
export function ChangePlanForm({ membership, onClose }: Readonly<{ membership: MembershipDto; onClose: () => void }>) {
  const today = businessToday()
  const { plan, picker } = usePlanPicker({ recurring: true })
  const [startsFrom, setStartsFrom] = useState<Start | "">("")
  const [extraIds, setExtraIds] = useState<string[]>([])
  const [unticked, setUnticked] = useState<string[]>([])
  const [agreed, setAgreed] = useState({ priceHt: "", deposit: "" })
  const { whole, loading, failed } = useWithBill(membership)
  const held = plan ? heldDiscounts(whole, { planId: plan.id, startsFrom, unticked }) : []
  const billUnread = failed && plan !== undefined && startsFrom === "now"
  const kept = keptBeside(held, startsFrom, membership.nextRenewalAt)
  const discounts = useChosenDiscounts({
    plan,
    firstDay: (startsFrom === "next_renewal" && membership.nextRenewalAt) || today,
    beside: kept.rows,
    taken: kept.taken,
  })

  // Extras belong to a plan: one the plan does not have never counts.
  const offered = plan?.extras ?? []
  const terms: ChangePlanDto | null =
    plan && startsFrom
      ? {
          planId: plan.id,
          startsFrom,
          extraIds: offered.filter(({ id }) => extraIds.includes(id)).map(({ id }) => id),
          discounts: discounts.given,
          removeDiscountIds: held.filter(({ ticked }) => !ticked).map(({ discount }) => discount.id),
          priceHt: agreedAmount(agreed.priceHt),
          deposit: agreedAmount(agreed.deposit),
        }
      : null
  const { change, bill, blocked, pending, error, submit, close } = useTermsChange({
    membershipId: membership.id,
    terms,
    preview: previewPlanChangeAction,
    save: changePlanAction,
    done: ({ startsFrom: start, planName, effectiveFrom }) =>
      start === "now" ? `Moved to ${planName}` : `Moves to ${planName} on ${longDate(effectiveFrom, today)}`,
    failed: "The plan could not be changed.",
    onClose,
  })

  const missing = () => {
    if (!plan) return "Choose a plan."
    if (!startsFrom) return "Choose when the change counts."
    if (discounts.problem) return discounts.problem
    if (loading && startsFrom === "now") return "Loading the discounts…"
    return blocked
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
      onClose={close}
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

      <ChangeStart
        membership={membership}
        today={today}
        now="The new plan replaces the old one for the whole current period."
        value={startsFrom}
        onChange={setStartsFrom}
      />
      <ChangeNotices membership={membership} change={change} />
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
      {(held.length > 0 || billUnread) && (
        <HeldDiscounts
          rows={held}
          failed={billUnread}
          onTick={(id, ticked) => setUnticked(ticked ? unticked.filter((other) => other !== id) : [...unticked, id])}
        />
      )}
      {plan && <DiscountsField {...discounts.field} title={held.length > 0 ? "New discounts" : "Discounts"} />}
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
