"use client"

import { useEffect, useState } from "react"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { getListDiscounts } from "@/lib/service"
import type { BookingDiscountDto, DiscountDto, ResourceDto } from "@/lib/service/HsService"
import { discountIneligibilityReason, formatDiscountValue, isInWindow } from "@/app/billing/discounts/discount-meta"
import { codeOfChoice, liveFirstByCode } from "./discount-lookup"

/** The discounts that fit the chosen room, and why a requested code does not. */
export function BookingDiscount({
  room,
  value,
  onChange,
  editing,
  initialDiscountId,
  initialDiscountSnapshot,
  requestedDiscountCode,
}: Readonly<{
  room: ResourceDto | undefined
  value: string
  onChange: (discountId: string, code?: string) => void
  editing: boolean
  /** The discount already on the booking, or "". */
  initialDiscountId: string
  /** Its own copy, so it keeps a name after leaving the list below. */
  initialDiscountSnapshot: BookingDiscountDto | null
  /** The code the visitor typed on the website. */
  requestedDiscountCode: string | null
}>) {
  const [discounts, setDiscounts] = useState<DiscountDto[]>([])
  // "not_found": the code matches nothing. Null: none requested, or not settled yet.
  const [requestedDiscountDetails, setRequestedDiscountDetails] = useState<DiscountDto | "not_found" | null>(null)

  // Fetched in both modes now: PATCH /bookings accepts `discountId` too
  // (docs/superpowers/plans/2026-08-29-booking-patch-discount.md).
  useEffect(() => {
    let cancelled = false
    getListDiscounts({ limit: 100, offset: 0, sort: "ASC", kind: "resource_rate", status: "active" })
      .then((page) => {
        if (cancelled) return
        setDiscounts((page.results ?? []) as DiscountDto[])
      })
      .catch((error) => console.error("Failed to load discounts", error))
    return () => {
      cancelled = true
    }
  }, [])

  // Resolves the visitor-requested code against the FULL catalog (no
  // kind/status/window filter) so a note can say *why* it can't be picked
  // — expired, archived, plan-kind, or scoped to other rates — rather than
  // the select silently offering nothing. Skipped once the code is already
  // showing as a real option (see `eligibleDiscounts` below): fetching
  // then would only re-confirm what the select already says. Depends on
  // primitive strings only, not `eligibleDiscounts` itself — that array is
  // rebuilt every render, and using it here would refire this on every
  // render forever; the "already covered" re-check happens again at
  // render time, right before the note is built.
  useEffect(() => {
    setRequestedDiscountDetails(null)
    if (!requestedDiscountCode || requestedDiscountCode === initialDiscountSnapshot?.code) return
    let cancelled = false
    getListDiscounts({ q: requestedDiscountCode, limit: 5, offset: 0, sort: "ASC" })
      .then((page) => {
        if (cancelled) return
        const match = liveFirstByCode((page.results ?? []) as DiscountDto[], requestedDiscountCode)
        setRequestedDiscountDetails(match ?? "not_found")
      })
      .catch((error) => console.error("Failed to resolve the requested discount code", error))
    return () => {
      cancelled = true
    }
  }, [requestedDiscountCode, initialDiscountSnapshot?.code])

  // A resource-rate discount fits this booking when it targets every rate
  // or names one of THIS resource's — the rates its extras come from too — and is inside its validity window.
  const resourceRateIds = new Set((room?.rates ?? []).map((rate) => rate.id))
  const eligibleDiscounts = discounts.filter(
    (discount) =>
      isInWindow(discount) &&
      (discount.appliesToAll || discount.resourceRateIds.some((id) => resourceRateIds.has(id)))
  )

  // Edit mode's safeguard (mirrors app/community/memberships/
  // membership-form-dialog.tsx's `assignedFallback`): the booking's own
  // discount can fall out of `eligibleDiscounts` above (archived, expired,
  // detached from this resource's rates since confirm) while it is still
  // the one actually applied. Without an option for it, the select would
  // silently land on "No discount" and an untouched save would clear it.
  // Built from the snapshot PATCH already returns on the booking — no
  // extra fetch needed.
  const assignedFallback =
    initialDiscountId && !eligibleDiscounts.some((discount) => discount.id === initialDiscountId)
      ? {
          id: initialDiscountId,
          label: initialDiscountSnapshot?.code
            ? `${initialDiscountSnapshot.code} — ${formatDiscountValue(initialDiscountSnapshot)} (no longer eligible)`
            : initialDiscountId,
        }
      : null

  // What to tell staff about the visitor's requested code when it is
  // neither a real option above (`eligibleDiscounts`) nor already what's
  // applied — the two cases that need no explanation at all. Built at
  // render time, not inside the resolution effect, so it always reflects
  // the CURRENT resource/eligibility rather than whatever they were when
  // the fetch fired.
  let requestedNote: string | null = null
  if (
    requestedDiscountCode &&
    requestedDiscountCode !== initialDiscountSnapshot?.code &&
    !eligibleDiscounts.some((discount) => discount.code === requestedDiscountCode)
  ) {
    if (requestedDiscountDetails === "not_found") {
      requestedNote = `Requested code ${requestedDiscountCode} is unknown`
    } else if (requestedDiscountDetails) {
      const reason = discountIneligibilityReason(requestedDiscountDetails, resourceRateIds)
      requestedNote = reason
        ? `Requested code ${requestedDiscountCode} can't be applied here — ${reason}`
        : null
    }
  }

  return (
      <div className="grid gap-2">
        <Label htmlFor="discountId" className="text-base">Discount</Label>
        <NativeSelect
          id="discountId"
          name="discountId"
          value={value}
          onChange={(e) => onChange(e.target.value, codeOfChoice(e.target.value, eligibleDiscounts, initialDiscountSnapshot))}
          disabled={!room}
          className="h-11 md:text-base"
        >
          <option value="">{room ? "No discount" : "Choose a room first"}</option>
          {/* The applied discount, kept selectable even after it has
              fallen out of the eligible list below — see `assignedFallback`. */}
          {assignedFallback && (
            <option key={assignedFallback.id} value={assignedFallback.id}>
              {assignedFallback.label}
            </option>
          )}
          {eligibleDiscounts.map((discount) => {
            // The visitor's own request, called out so staff don't have to
            // remember it — but only while it isn't already what's
            // applied, which needs no extra flag.
            const isRequested =
              requestedDiscountCode === discount.code && discount.id !== initialDiscountId
            return (
              <option key={discount.id} value={discount.id}>
                {discount.code} — {formatDiscountValue(discount)}
                {isRequested ? " — requested by the visitor" : ""}
              </option>
            )
          })}
        </NativeSelect>
        {/* The requested code named a discount that either doesn't exist
            or exists but can't be used here — say which, and why, rather
            than leaving staff to guess why it isn't in the list above. */}
        {requestedNote && (
          <p className="text-sm text-muted-foreground">{requestedNote}</p>
        )}
        {/* Hidden field the action reads to tell "left untouched" apart
            from "explicitly cleared" — see updateBookingAction. */}
        {editing && <input type="hidden" name="currentDiscountId" value={initialDiscountId} />}
      </div>
  )
}
