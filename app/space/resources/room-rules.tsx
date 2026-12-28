"use client"

import { SelectField } from "@/components/form/fields"
import { FormSection } from "@/components/form/form-section"
import { duration } from "./room-facts"

export interface BookingRules {
  /** Minutes as text; empty for no limit. */
  shortest: string
  longest: string
  /** Hours before the start. */
  cancel: string
}

const LENGTHS = [30, 60, 90, 120, 180, 240, 360, 480, 600]
const NOTICE = [0, 1, 2, 4, 12, 24, 48, 72, 168]

/** What it has now stays on the list, whoever set it. */
const withSaved = (offered: number[], saved?: number | null) =>
  saved && !offered.includes(saved) ? [...offered, saved].toSorted((a, b) => a - b) : offered

/** Why these rules cannot go together, or null. */
export function rulesProblem({ shortest, longest }: BookingRules): string | null {
  return shortest && longest && Number(shortest) > Number(longest) ? "The longest booking cannot be shorter than the shortest." : null
}

function noticeText(hours: number): string {
  if (hours === 0) return "At any time before it starts"
  if (hours < 48) return `Up to ${hours} ${hours === 1 ? "hour" : "hours"} before`
  return hours % 24 === 0 ? `Up to ${hours / 24} days before` : `Up to ${hours} hours before`
}

/** How long a booking may be, and how late a member can cancel one. */
export function RoomRules({
  rules,
  onChange,
  saved,
}: Readonly<{
  rules: BookingRules
  onChange: (rules: BookingRules) => void
  saved?: { minDurationMin?: number | null; maxDurationMin?: number | null; cancellationHours?: number } | null
}>) {
  const lengths = (own?: number | null) =>
    withSaved(LENGTHS, own).map((minutes) => (
      <option key={minutes} value={minutes}>{duration(minutes)}</option>
    ))
  return (
    <FormSection title="Booking rules" hint="They count for new bookings, also on the website.">
      <div className="mt-3 grid gap-5 sm:grid-cols-2">
        <SelectField
          name="minDurationMin"
          label="Shortest booking"
          value={rules.shortest}
          onChange={(event) => onChange({ ...rules, shortest: event.target.value })}
        >
          <option value="">No limit</option>
          {lengths(saved?.minDurationMin)}
        </SelectField>
        <SelectField
          name="maxDurationMin"
          label="Longest booking"
          value={rules.longest}
          onChange={(event) => onChange({ ...rules, longest: event.target.value })}
          problem={rulesProblem(rules)}
        >
          <option value="">No limit</option>
          {lengths(saved?.maxDurationMin)}
        </SelectField>
        <SelectField
          name="cancellationHours"
          label="Members can cancel"
          value={rules.cancel}
          onChange={(event) => onChange({ ...rules, cancel: event.target.value })}
          hint="You can always cancel for them."
          fieldClassName="sm:col-span-2"
        >
          {withSaved(NOTICE, saved?.cancellationHours).map((hours) => (
            <option key={hours} value={hours}>{noticeText(hours)}</option>
          ))}
        </SelectField>
      </div>
    </FormSection>
  )
}
