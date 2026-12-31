"use client"

import { CheckField, SelectField } from "@/components/form/fields"
import type { BookingFreeReason } from "@/lib/service/HsService"
import { FREE_REASON_LABELS } from "./free-reason"

/** Empty until staff choose: a reason nobody picked would be recorded wrongly. */
export type FreeReasonChoice = BookingFreeReason | ""

export function FreeReasonField({ value, onChange }: Readonly<{ value: FreeReasonChoice; onChange: (reason: FreeReasonChoice) => void }>) {
  return (
    <SelectField name="freeReason" label="Why is it free" value={value} onChange={(event) => onChange(event.target.value as FreeReasonChoice)}>
      <option value="">Choose a reason</option>
      {Object.entries(FREE_REASON_LABELS).map(([reason, label]) => (
        <option key={reason} value={reason}>{label}</option>
      ))}
    </SelectField>
  )
}

/** Makes a new booking free, with the reason. Posts `isFree` and `freeReason`. */
export function FreeBooking({
  checked,
  onCheckedChange,
  reason,
  onReasonChange,
}: Readonly<{
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  reason: FreeReasonChoice
  onReasonChange: (reason: FreeReasonChoice) => void
}>) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
      <CheckField name="isFree" checked={checked} onChange={(event) => onCheckedChange(event.target.checked)}>
        Free booking: no credits, no charge
      </CheckField>
      {checked && <FreeReasonField value={reason} onChange={onReasonChange} />}
    </div>
  )
}
