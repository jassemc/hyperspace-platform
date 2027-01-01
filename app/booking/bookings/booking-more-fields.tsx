"use client"

import type { ReactNode } from "react"
import { Field, MoreFields, TextArea, TextField } from "@/components/form/fields"
import { guestsProblem } from "./guests"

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
  /** Absent on an edit, as only a new booking can be made free, and when it stands next to the customer. */
  free?: ReactNode
  /** The discount or voucher. */
  children: ReactNode
}>) {
  return (
    <MoreFields
      defaultOpen={defaultOpen}
      label={free ? "Title, guests, notes, discount, voucher or free booking" : "Title, guests, notes, discount and voucher"}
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
      {free}
    </MoreFields>
  )
}
