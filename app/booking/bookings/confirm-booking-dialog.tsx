"use client"

import { useEffect, useState } from "react"
import { CheckField, SelectField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { getListDiscounts, getResource } from "@/lib/service"
import type { BookingCreditChoiceDto, BookingDto, BookingFreeReason, DiscountDto } from "@/lib/service/HsService"
import { discountIneligibilityReason, formatDiscountValue, isInWindow } from "@/app/billing/discounts/discount-meta"
import { CreditQuestionDialog } from "./credit-question-dialog"
import { FREE_REASON_LABELS } from "./free-reason"
import { liveFirstByCode } from "./discount-lookup"
import type { ConfirmOptions, ConfirmResult } from "./use-booking-mutations"

/**
 * Confirming a website request prices it and writes the charge, so the
 * one question worth asking first is "is this one on the house?" — a
 * partner's request usually is. Pre-ticked when the company is tagged
 * `partner`, which is the only hint the row carries.
 */
export function ConfirmBookingDialog({ onOpenChange, booking, pending, onConfirm, partnerTagged }: Readonly<{
  onOpenChange: (open: boolean) => void
  booking: BookingDto
  pending: boolean
  partnerTagged: boolean
  /** Closes this when it is confirmed; can answer with a question instead. */
  onConfirm: (opts: ConfirmOptions) => Promise<ConfirmResult>
}>) {
  const [isFree, setIsFree] = useState(partnerTagged)
  const [question, setQuestion] = useState<BookingCreditChoiceDto | null>(null)
  const [reason, setReason] = useState<BookingFreeReason>("partnership")
  const [discounts, setDiscounts] = useState<DiscountDto[]>([])
  const [discountId, setDiscountId] = useState("")
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  // Kept alongside `discounts` (both set by the same fetch below) so the
  // requested-code note can explain a rate mismatch, not just quote it.
  const [resourceRateIds, setResourceRateIds] = useState<Set<string>>(new Set())
  // The requested code's own record, resolved against the UNFILTERED
  // catalog — only once it isn't already an option in `discounts` — purely
  // to explain why it can't be picked. "not_found" means the code matches
  // nothing at all; `null` means no code was requested, or the lookup
  // hasn't settled yet.
  const [requestedDiscountDetails, setRequestedDiscountDetails] = useState<DiscountDto | "not_found" | null>(
    null
  )
  const customer = booking.member?.fullName || booking.company?.name || booking.title

  // Fetched once per mount (this dialog is only mounted while open, see
  // booking-row-actions.tsx) rather than on every keystroke: the room's
  // rates and the active discount catalog both fit in one page.
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    Promise.all([
      getResource(booking.resourceId),
      getListDiscounts({ limit: 100, offset: 0, sort: "ASC", kind: "resource_rate", status: "active" }),
    ])
      .then(([resource, page]) => {
        if (cancelled) return
        const rateIds = new Set((resource.rates ?? []).map((rate) => rate.id))
        const eligible = ((page.results ?? []) as DiscountDto[]).filter(
          (discount) =>
            isInWindow(discount) &&
            (discount.appliesToAll || discount.resourceRateIds.some((id) => rateIds.has(id)))
        )
        setDiscounts(eligible)
        setResourceRateIds(rateIds)
        // The visitor's requested code only pre-selects when it is still
        // an eligible, resolvable discount for this exact resource — an
        // expired or unrelated code leaves the select on "No discount"
        // rather than silently applying something else.
        const requested = booking.requestedDiscountCode
          ? eligible.find((discount) => discount.code === booking.requestedDiscountCode)
          : undefined
        setDiscountId(requested?.id ?? "")
      })
      .catch((error) => {
        console.error("Failed to load discount options", error)
        if (!cancelled) setFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [booking.resourceId, booking.requestedDiscountCode])

  // Resolves the requested code against the FULL catalog (no kind/status/
  // window filter) so a note can say *why* it can't be picked — expired,
  // archived, plan-kind, or scoped to other rates — rather than the generic
  // "no longer applies" the select's own silence used to leave staff with.
  // Waits on `loading`: `discounts` starts `[]` before the first fetch
  // settles, and firing this against that placeholder would call it
  // "unknown" for a code the eligible-list fetch was about to explain fine.
  useEffect(() => {
    setRequestedDiscountDetails(null)
    const code = booking.requestedDiscountCode
    if (!code || loading || failed || discounts.some((discount) => discount.code === code)) return
    let cancelled = false
    getListDiscounts({ q: code, limit: 5, offset: 0, sort: "ASC" })
      .then((page) => {
        if (cancelled) return
        const match = liveFirstByCode((page.results ?? []) as DiscountDto[], code)
        setRequestedDiscountDetails(match ?? "not_found")
      })
      .catch((error) => console.error("Failed to resolve the requested discount code", error))
    return () => {
      cancelled = true
    }
  }, [booking.requestedDiscountCode, discounts, loading, failed])

  // What to tell staff about the requested code when it is neither a real
  // option above nor resolvable at all — built at render time so it always
  // reflects the current `discounts`/`resourceRateIds`, not whatever they
  // were when the resolution fetch fired.
  let requestedNote: string | null = null
  if (
    booking.requestedDiscountCode &&
    !discounts.some((discount) => discount.code === booking.requestedDiscountCode)
  ) {
    if (requestedDiscountDetails === "not_found") {
      requestedNote = `They gave the code ${booking.requestedDiscountCode}, which does not exist.`
    } else if (requestedDiscountDetails) {
      const ineligibleReason = discountIneligibilityReason(requestedDiscountDetails, resourceRateIds)
      requestedNote = ineligibleReason
        ? `They gave the code ${booking.requestedDiscountCode}, which cannot be used here: ${ineligibleReason}.`
        : null
    }
  }

  const confirm = async (useCredits?: boolean) => {
    const answer = await onConfirm({
      ...(isFree ? { isFree, freeReason: reason } : { isFree: false }),
      // A free booking keeps no discount, so none is sent.
      ...(!isFree && discountId ? { discountId } : {}),
      ...(useCredits === undefined ? {} : { useCredits }),
    })
    setQuestion(typeof answer === "object" ? answer : null)
  }

  const hint = () => {
    if (failed) {
      return booking.requestedDiscountCode
        ? `The discounts could not be loaded. They gave the code ${booking.requestedDiscountCode}: close this and try again to use it.`
        : "The discounts could not be loaded. Close this and try again to give one."
    }
    return loading ? null : requestedNote
  }

  return (
    <FormDialog
      small
      title="Confirm this booking?"
      description={`${customer ? `${customer} gets` : "They get"} ${booking.resource.name}, and it is charged unless it is free.`}
      onClose={() => onOpenChange(false)}
      onSubmit={() => confirm()}
      aside={
        <SaveBlock
          label={isFree ? "Confirm as free" : "Confirm booking"}
          pending={pending}
          pendingLabel="Confirming…"
          // Confirmed before they are here, a code they were promised would be lost.
          missing={loading && !isFree ? "Loading the discounts…" : null}
          error={null}
        />
      }
    >
      {question && (
        <CreditQuestionDialog
          choice={question}
          customer={customer ?? null}
          payLabel="Pay without credits"
          pending={pending}
          onAnswer={confirm}
          onBack={() => setQuestion(null)}
        />
      )}
      <CheckField name="isFree" checked={isFree} onChange={(event) => setIsFree(event.target.checked)}>
        It is free: no charge and no credits used
      </CheckField>
      {isFree ? (
        <SelectField name="freeReason" label="Why is it free" value={reason} onChange={(event) => setReason(event.target.value as BookingFreeReason)}>
          {Object.entries(FREE_REASON_LABELS).map(([value, text]) => (
            <option key={value} value={value}>{text}</option>
          ))}
        </SelectField>
      ) : (
        <SelectField
          name="discountId"
          label="Discount"
          value={discountId}
          onChange={(event) => setDiscountId(event.target.value)}
          disabled={loading || failed}
          hint={hint()}
        >
          <option value="">{loading ? "Loading…" : "No discount"}</option>
          {discounts.map((discount) => (
            <option key={discount.id} value={discount.id}>
              {`${discount.code}, ${formatDiscountValue(discount)}${discount.code === booking.requestedDiscountCode ? ", the code they gave" : ""}`}
            </option>
          ))}
        </SelectField>
      )}
    </FormDialog>
  )
}
