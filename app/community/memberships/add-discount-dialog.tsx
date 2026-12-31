"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { formatDiscountValue, lastsWords } from "@/app/billing/discounts/discount-meta"
import { DayField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { ListPicker } from "@/components/form/list-picker"
import type { PickerOption } from "@/components/form/search-picker"
import { SaveBlock, SummaryPrice } from "@/components/form/summary"
import { formatHt } from "@/lib/format"
import type { DiscountDto, MembershipDto } from "@/lib/service/HsService"
import { addDiscountAction, previewDiscountAction } from "./actions"
import { membershipSnapshot } from "./membership-snapshot"
import { cycleMonthsOf, dayWords, nextBillLines } from "./membership-value"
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
    // Free time can be earned twice.
    taken: membership.discounts.flatMap(({ discountId, freeCount }) => (discountId && !freeCount ? [discountId] : [])),
  })
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The only bill of a plan sold once is made, so only one for rooms can still count.
  const offered = discounts.offered.filter(({ kind }) => !once || kind === "resource_rate")
  const [given] = discounts.given
  const chosen = offered.find(({ id }) => id === given?.discountId)
  const answer = useChangePreview(membership.id, given && !discounts.problem ? given : null, previewDiscountAction)

  const nextBill = answer?.preview ? answer.preview.nextBill : given ? undefined : membership.nextBill
  const usualHt = answer?.preview?.usualNetHt ?? membership.cycle.totalHt
  const missing = () => {
    if (!given) return "Choose a discount."
    if (discounts.problem) return discounts.problem
    if (!answer) return "Working out the next bill…"
    return answer.success ? null : (answer.error ?? "The next bill could not be worked out.")
  }

  const description = () => {
    if (once) return "This plan is sold once and its only bill is made, so only a discount on room bookings can still count."
    return membership.nextBill ? "It counts from the next bill on. Bills already made stay." : undefined
  }

  // Plain state, not a form action: the page behind redraws while this waits, which could lose the answer.
  const submit = async () => {
    if (!given || !chosen) return
    setPending(true)
    setError(null)
    try {
      const result = await addDiscountAction(membership.id, { ...given, ...(note.trim() && { note: note.trim() }) })
      if (result.success) {
        toast.success(`${chosen.code} added`)
        router.refresh()
        onClose()
      } else {
        setError(result.error ?? "The discount could not be added.")
      }
    } catch {
      setError("No answer came back, so this may or may not be saved. Reload the page before you try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <FormDialog
      small
      title="Add a discount"
      description={description()}
      onClose={() => !pending && onClose()}
      onSubmit={submit}
      aside={
        <>
          <div aria-live="polite">
            {nextBill && (
              <SummaryPrice
                lines={nextBillLines(nextBill, membership.plannedChange ? [] : membershipSnapshot(membership).extras.map(({ name }) => name))}
                totalLabel={`Next bill, ${dayWords(nextBill.startsAt, today)}`}
                total={formatHt(nextBill.totalHt)}
                then={{ label: "Usual price", amount: formatHt(usualHt) }}
              />
            )}
            {nextBill === null && !once && <p className="text-sm">No further bill will come, so a discount off the plan will not count.</p>}
          </div>
          <SaveBlock label="Add discount" pending={pending} pendingLabel="Adding…" missing={missing()} error={error} />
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
        value={chosen ? option(chosen) : null}
        onChange={(next) => discounts.field.onChange(next ? [{ discountId: next.id, lastDay: "" }] : [])}
      />
      {chosen && !chosen.freeCount && !chosen.durationCycles && (
        <DayField
          label="Last day, if it has one"
          name="lastDay"
          value={discounts.field.value[0]?.lastDay ?? ""}
          onChange={(lastDay) => discounts.field.onChange([{ discountId: chosen.id, lastDay }])}
          min={today}
          placeholder="No end"
          clearable
        />
      )}
      <TextField name="note" label="Note" hint="Only staff see this." maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} />
    </FormDialog>
  )
}
