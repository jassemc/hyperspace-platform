"use client"

import type { ReactNode } from "react"
import { CheckField, Field, MoreFields, TextArea, TextField } from "@/components/form/fields"
import { NativeSelect } from "@/components/ui/native-select"
import { guestsProblem } from "./guests"
import { FREE_REASON_LABELS } from "./free-reason"

/** What most bookings leave alone, folded away. Folded fields are still posted. */
export function BookingMoreFields({
  defaultOpen,
  title,
  onTitleChange,
  notes,
  onNotesChange,
  guests,
  onGuestsChange,
  free,
  children,
}: Readonly<{
  defaultOpen: boolean
  title: string
  onTitleChange: (title: string) => void
  notes: string
  onNotesChange: (notes: string) => void
  /** One name per line. */
  guests: string
  onGuestsChange: (guests: string) => void
  /** Absent on an edit: only a new booking can be made free. */
  free?: { checked: boolean; onChange: (checked: boolean) => void }
  /** The discount. */
  children: ReactNode
}>) {
  return (
    <MoreFields
      defaultOpen={defaultOpen}
      label={free ? "Title, guests, notes, discount or free booking" : "Title, guests, notes and discount"}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="title"
          label="Title"
          placeholder="Team stand-up"
          value={title}
          onChange={(event) => onTitleChange(event.target.value)}
        />
        {children}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="guests" label="Guests" hint="One name per line, for the front desk." problem={guestsProblem(guests)}>
          <TextArea id="guests" name="guests" value={guests} onChange={(event) => onGuestsChange(event.target.value)} />
        </Field>
        <Field id="notes" label="Notes">
          <TextArea id="notes" name="notes" value={notes} onChange={(event) => onNotesChange(event.target.value)} />
        </Field>
      </div>
      {free && (
        <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
          <CheckField name="isFree" checked={free.checked} onChange={(event) => free.onChange(event.target.checked)}>
            Free booking: no credits, no charge
          </CheckField>
          {free.checked && (
            <NativeSelect name="freeReason" aria-label="Why it is free" defaultValue="partnership" className="h-11 md:text-base">
              {Object.entries(FREE_REASON_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </NativeSelect>
          )}
        </div>
      )}
    </MoreFields>
  )
}
