"use client"

import { useState } from "react"
import { TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock, SummaryFacts, SummaryPrice, SummarySection } from "@/components/form/summary"
import { longDate } from "@/components/record/account"
import { businessToday, formatHt } from "@/lib/format"
import type { ChangePriceDto, MembershipDto } from "@/lib/service/HsService"
import { changePriceAction, previewPriceChangeAction } from "./actions"
import { ChangeNotices, ChangeStart, type Start } from "./change-start"
import { agreedAmount } from "./quote-price"
import { membershipSnapshot } from "./membership-snapshot"
import { priceChangeBlocker } from "./plan-change"
import { useTermsChange } from "./use-terms-change"

/** Another price for this membership only. Mount it only while open. */
export function ChangePriceForm({ membership, onClose }: Readonly<{ membership: MembershipDto; onClose: () => void }>) {
  const today = businessToday()
  const [typed, setTyped] = useState("")
  const [startsFrom, setStartsFrom] = useState<Start | "">("")
  const priceNow = membershipSnapshot(membership).plan?.priceHt
  const priceHt = agreedAmount(typed)
  const valid = priceHt !== undefined && priceHt >= 0
  const { change, bill, blocked, askAgain, pending, error, submit, close } = useTermsChange<ChangePriceDto>({
    membershipId: membership.id,
    terms: valid && startsFrom ? { priceHt, startsFrom } : null,
    preview: previewPriceChangeAction,
    save: changePriceAction,
    done: ({ startsFrom: start, effectiveFrom }) =>
      start === "now" ? "Price changed" : `Price changes on ${longDate(effectiveFrom, today)}`,
    failed: "The price could not be changed.",
    onClose,
  })

  const waiting = priceChangeBlocker(membership, priceHt)
  const replaces = !membership.plannedChange || membership.plannedChange.priceOnly
  const missing = () => {
    if (!replaces) return waiting
    if (!valid) return "Enter a price of 0 or more."
    if (waiting) return waiting
    if (!startsFrom) return "Choose when the change counts."
    return blocked
  }

  return (
    <FormDialog
      title="Change price"
      onClose={close}
      onSubmit={submit}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Price now", value: priceNow == null ? undefined : formatHt(priceNow) },
              { label: "New price", value: valid && formatHt(priceHt) },
              { label: "Counts from", value: change && longDate(change.effectiveFrom, today) },
            ]}
          />
          {bill && (
            <SummarySection>
              <SummaryPrice {...bill} />
            </SummarySection>
          )}
          <SaveBlock label="Change price" pending={pending} missing={missing()} onRetry={askAgain} error={error} />
        </>
      }
    >
      <TextField
        label="New price"
        hint="In TND HT, for this membership only. Extras, discounts, credits and deposit stay."
        name="priceHt"
        type="number"
        min="0"
        step="0.001"
        inputMode="decimal"
        placeholder={priceNow == null ? undefined : String(priceNow)}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
        required
        data-autofocus
      />
      <ChangeStart
        membership={membership}
        today={today}
        now="The new price counts for the whole current period."
        value={startsFrom}
        onChange={setStartsFrom}
      />
      {replaces && <ChangeNotices membership={membership} change={change} />}
    </FormDialog>
  )
}
