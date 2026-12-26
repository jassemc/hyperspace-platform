"use client"

import type { ReactNode } from "react"
import { ChevronDown } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect } from "@/components/ui/native-select"
import { FREE_REASON_LABELS } from "./free-reason"

/** What most bookings leave alone, folded away. Folded fields are still posted. */
export function BookingMoreFields({
  defaultOpen,
  title,
  onTitleChange,
  notes,
  onNotesChange,
  free,
  children,
}: Readonly<{
  defaultOpen: boolean
  title: string
  onTitleChange: (title: string) => void
  notes: string
  onNotesChange: (notes: string) => void
  /** Absent on an edit: only a new booking can be made free. */
  free?: { checked: boolean; onChange: (checked: boolean) => void }
  /** The discount. */
  children: ReactNode
}>) {
  return (
    <details open={defaultOpen || undefined} className="group border-t pt-2">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-md font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        {free ? "Title, notes, discount or free booking" : "Title, notes and discount"}
      </summary>
      <div className="grid gap-5 pb-1 pt-3">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-2">
            <Label htmlFor="title" className="text-base">Title</Label>
            <Input
              id="title"
              name="title"
              className="h-11 md:text-base"
              placeholder="Team stand-up"
              value={title}
              onChange={(event) => onTitleChange(event.target.value)}
            />
          </div>
          {children}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="notes" className="text-base">Notes</Label>
          <textarea
            id="notes"
            name="notes"
            rows={3}
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </div>
        {free && (
          <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
            <label className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                name="isFree"
                className="size-5 accent-primary"
                checked={free.checked}
                onChange={(event) => free.onChange(event.target.checked)}
              />
              Free booking: no credits, no charge
            </label>
            {free.checked && (
              <NativeSelect name="freeReason" aria-label="Why it is free" defaultValue="partnership" className="h-11 md:text-base">
                {Object.entries(FREE_REASON_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </NativeSelect>
            )}
          </div>
        )}
      </div>
    </details>
  )
}
