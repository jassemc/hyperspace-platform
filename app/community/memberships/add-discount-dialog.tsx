"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { formatDiscountValue, lastsWords } from "@/app/billing/discounts/discount-meta"
import { chosenId, chosenTerms } from "@/components/form/chosen-discounts"
import { voucherRow } from "@/components/form/discounts-field"
import { DayField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { ListPicker } from "@/components/form/list-picker"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock, SummaryPrice } from "@/components/form/summary"
import { VoucherField } from "@/components/form/voucher-field"
import { formatHt, formatTtc } from "@/lib/format"
import type { DiscountDto, MembershipDto } from "@/lib/service/HsService"
import { addDiscountAction, previewDiscountAction } from "./actions"
import { addableDiscounts, addedDiscountWords, lastDayHint, takenDiscounts } from "./added-discount"
import { CHANGE_MAY_BE_SAVED, keepDoubt, NO_ANSWER } from "./membership-problems"
import { membershipSnapshot } from "./membership-snapshot"
import { cycleMonthsOf, dayWords, nextBillLines, usualPrice } from "./membership-value"
import { useChosenDiscounts } from "./use-chosen-discounts"
import { useChangePreview } from "./use-terms-change"

const option = (discount: DiscountDto): PickerOption => ({
  id: discount.id,
  title: discount.code,
  detail: `${discount.name}, ${formatDiscountValue(discount)}, ${discount.kind === "plan" ? lastsWords(discount) : "on room bookings"}`,
})

/** Gives one more discount to a membership that runs. Mount it only while open. */
export function AddDiscountDialog({
  membership,
  today,
  onClose,
}: Readonly<{ membership: MembershipDto; today: string; onClose: () => void }>) {
  const router = useRouter()
  const once = cycleMonthsOf(membership) === null
  const discounts = useChosenDiscounts({
    plan: { id: membership.planId, kind: once ? "one_off" : "recurring" },
    firstDay: today,
    beside: membership.discounts,
    taken: takenDiscounts(membership),
    single: true,
  })
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // A try without a clear answer may have added it.
  const [unsure, setUnsure] = useState(false)

  const offered = addableDiscounts(discounts.offered, membership)
  const [given] = discounts.given
  const [one] = discounts.field.value
  const lastDay = one?.lastDay ?? ""
  const chosen = one && chosenTerms(one, offered)
  const picked = () => {
    if (!one) return null
    if ("voucher" in one) return voucherRow(one.voucher, once)
    const discount = offered.find(({ id }) => id === chosenId(one))
    return discount ? option(discount) : null
  }
  const { state: answer, askAgain } = useChangePreview(membership.id, given && !discounts.problem ? given : null, previewDiscountAction)

  const nextBill = answer?.preview ? answer.preview.nextBill : given ? undefined : membership.nextBill
  const usual = usualPrice(membership)
  const missing = () => {
    if (!given) return "Choose a discount."
    if (discounts.problem) return discounts.problem
    if (!answer) return "Working out the next bill…"
    return answer.success ? null : (keepDoubt(answer, unsure, CHANGE_MAY_BE_SAVED).error ?? "The next bill could not be worked out.")
  }

  // Plain state, not a form action: the page behind redraws while this waits, which could lose the answer.
  const submit = async () => {
    if (!given || !chosen) return
    setPending(true)
    setError(null)
    try {
      const result = keepDoubt(await addDiscountAction(membership.id, { ...given, ...(note.trim() && { note: note.trim() }) }), unsure, CHANGE_MAY_BE_SAVED)
      setUnsure(Boolean(result.unsure))
      if (result.success) {
        toast.success(`${chosen.voucherCode ? `Voucher ${chosen.voucherCode}` : chosen.code} added`)
        router.refresh()
        onClose()
      } else {
        setError(result.error ?? "The discount could not be added.")
      }
    } catch {
      setUnsure(true)
      setError(NO_ANSWER)
    } finally {
      setPending(false)
    }
  }

  return (
    <FormDialog
      small
      title="Add a discount"
      description={addedDiscountWords(membership, chosen, lastDay)}
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={
        <>
          <div aria-live="polite">
            {nextBill && (
              <SummaryPrice
                lines={nextBillLines(nextBill, membership.plannedChange ? [] : membershipSnapshot(membership).extras.map(({ name }) => name))}
                totalLabel={`Next bill, ${dayWords(nextBill.startsAt, today)}`}
                total={formatTtc(nextBill.totalTtc)}
                ht={formatHt(nextBill.totalHt)}
                then={{ label: usual.label, amount: formatTtc(answer?.preview?.usualNetTtc ?? usual.amountTtc) }}
              />
            )}
          </div>
          <SaveBlock label="Add discount" pending={pending} pendingLabel="Adding…" missing={missing()} onRetry={askAgain} error={error} />
        </>
      }
    >
      <ListPicker
        label="Discount"
        placeholder="Code or name of a discount"
        name="discountId"
        options={discounts.loading ? null : offered.map(option)}
        failed={discounts.failed}
        empty={`There is no other discount for ${once ? "rooms" : "this plan"}.`}
        value={picked()}
        onChange={(next) => discounts.field.onChange(next ? [{ discountId: next.id, lastDay: "" }] : [])}
      />
      {/* The only bill of a plan sold once is made, and a voucher here is never for rooms. */}
      {discounts.field.code && !once && <VoucherField kind="plan" {...discounts.field.code} />}
      {one && chosen && !chosen.freeCount && !chosen.durationCycles && (
        <DayField
          label="Last day, if it has one"
          name="lastDay"
          value={lastDay}
          onChange={(day) => discounts.field.onChange([{ ...one, lastDay: day }])}
          min={today}
          hint={lastDayHint(chosen, lastDay, membership.nextBill, today)}
          placeholder="No end"
          clearable
        />
      )}
      <TextField name="note" label="Note" hint="Only staff see this." maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
    </FormDialog>
  )
}
