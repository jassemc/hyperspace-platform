"use client"

import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { X } from "lucide-react"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import type { FoundCode } from "@/components/form/chosen-discounts"
import { Field } from "@/components/form/fields"
import { VoucherField } from "@/components/form/voucher-field"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import type { BookingDiscountDto, DiscountDto, ResourceDto } from "@/lib/service/HsService"
import { type BookingChoice, chosenFrom } from "./discount-lookup"

/** One discount for a booking, or one voucher in its place. Posts `discountId` and `voucherCode`. */
export function BookingDiscount({
  room,
  offered,
  loading,
  failed,
  value,
  onChange,
  kept = null,
  held = null,
  note = null,
  problem = null,
  waiting = false,
}: Readonly<{
  room: ResourceDto | undefined
  /** Those for this room. */
  offered: DiscountDto[]
  loading: boolean
  failed: boolean
  value: BookingChoice | null
  onChange: (choice: BookingChoice | null) => void
  /** The discount already on the booking, so it has a name after it left the offer. */
  kept?: BookingDiscountDto | null
  /** The code of the voucher already on the booking: the look-up calls it used. */
  held?: string | null
  /** What the code is that the customer typed. */
  note?: string | null
  /** Why the chosen voucher cannot be used any more, as the room is another one now. */
  problem?: string | null
  /** The booking is not confirmed yet, and takes a voucher only then. */
  waiting?: boolean
}>) {
  const section = useRef<HTMLDivElement>(null)
  /** Why the last code was not added. It was about the room of then. */
  const [refusal, setRefusal] = useState<{ room: ResourceDto; refused: string } | null>(null)
  const voucher = value && "voucherCode" in value ? value : null
  const chosen = value && "discountId" in value ? value : null

  const change = (next: BookingChoice | null) => {
    setRefusal(null)
    onChange(next)
  }
  const add = (found: FoundCode): boolean => {
    if (!room) return false
    const answer = chosenFrom(found, room, held)
    if ("refused" in answer) {
      setRefusal({ room, refused: answer.refused })
      return false
    }
    change(answer.choice)
    return true
  }
  const choose = (id: string) => {
    const code = offered.find((discount) => discount.id === id)?.code ?? (kept?.discountId === id ? kept.code : chosen?.code)
    change(id && code ? { discountId: id, code } : null)
  }
  // The button goes with its row, so the focus needs another place.
  const takeOff = () => {
    flushSync(() => change(null))
    section.current?.querySelector("select")?.focus()
  }

  /** One that is not in the list keeps its place in it, or an untouched save would take it off. */
  const others = [...new Map([kept, chosen].flatMap((one) => (one && !offered.some(({ id }) => id === one.discountId) ? [[one.discountId, one.code]] : [])))]
  const otherLabel = (id: string, code: string) =>
    !loading && kept?.discountId === id ? `${code}, ${formatDiscountValue(kept)} (no longer offered)` : code

  const none = () => {
    if (loading) return "Loading…"
    if (!room && !failed) return "Choose a room first"
    return voucher ? "The voucher, and no discount" : "No discount"
  }
  const hint = [failed && "The discounts could not be loaded. Close this and open it again to give one.", note, waiting && "A voucher is used when you confirm the booking."]
    .filter(Boolean)
    .join(" ")

  return (
    <div ref={section} className="grid content-start gap-5">
      <input type="hidden" name="discountId" value={chosen?.discountId ?? ""} />
      <input type="hidden" name="voucherCode" value={voucher?.voucherCode ?? ""} />
      <Field id="booking-discount" label="Discount" hint={hint}>
        <NativeSelect
          id="booking-discount"
          aria-describedby={hint ? "booking-discount-note" : undefined}
          value={chosen?.discountId ?? ""}
          onChange={(event) => choose(event.target.value)}
          disabled={!room || loading}
          className="h-11 md:text-base"
        >
          <option value="">{none()}</option>
          {others.map(([id, code]) => (
            <option key={id} value={id}>
              {otherLabel(id, code)}
            </option>
          ))}
          {offered.map((discount) => (
            <option key={discount.id} value={discount.id}>
              {`${discount.code}, ${formatDiscountValue(discount)}`}
            </option>
          ))}
        </NativeSelect>
      </Field>
      {voucher && (
        <div className="flex min-h-11 items-center gap-3 border-b pb-1.5">
          <span className="min-w-0 flex-1">
            <span className="block font-bold wrap-anywhere">{voucher.title}</span>
            <span className="block text-sm text-muted-foreground">{voucher.detail}</span>
            {problem && <span role="alert" className="block text-sm font-semibold text-destructive">{problem}</span>}
          </span>
          <Button type="button" variant="ghost" size="icon" aria-label={`Take off voucher ${voucher.voucherCode}`} onClick={takeOff} className="size-11 shrink-0">
            <X aria-hidden="true" />
          </Button>
        </div>
      )}
      {room && !waiting && (
        <VoucherField
          kind="resource_rate"
          onFound={(found) => add({ voucher: found })}
          onDiscount={(found) => add({ discount: found })}
          message={refusal?.room === room ? refusal.refused : null}
          reusable={held ? [held] : undefined}
        />
      )}
    </div>
  )
}
