"use client"

import { SelectField } from "@/components/form/fields"
import { FormSection } from "@/components/form/form-section"
import type { ResourceDto } from "@/lib/service/HsService"
import { daysAhead, duration, hoursBefore } from "./room-facts"

export interface BookingRules {
  /** Minutes as text; empty for no limit. */
  shortest: string
  longest: string
  /** Hours before the start. */
  cancel: string
  /** Minutes between two bookings, hours of notice and days ahead; empty for no rule. */
  gap: string
  notice: string
  ahead: string
}

const LENGTHS = [30, 60, 90, 120, 180, 240, 360, 480, 600]
const CANCEL = [0, 1, 2, 4, 12, 24, 48, 72, 168]
/** The website offers a start every half hour, so a shorter gap would act like 30 minutes. */
const GAPS = [30, 60, 90, 120]
const NOTICE = [1, 2, 4, 12, 24, 48, 72, 168]
const AHEAD = [7, 14, 30, 60, 90, 180, 365]


/** What it has now stays on the list, whoever set it. */
const withSaved = (offered: number[], saved?: number | null) =>
  saved && !offered.includes(saved) ? [...offered, saved].toSorted((a, b) => a - b) : offered

/** Why these rules cannot go together, or null. */
export function rulesProblem({ shortest, longest }: Pick<BookingRules, "shortest" | "longest">): string | null {
  return shortest && longest && Number(shortest) > Number(longest) ? "The longest booking cannot be shorter than the shortest." : null
}

function noticeText(hours: number): string {
  if (hours === 0) return "At any time before it starts"
  if (hours < 48) return `Up to ${hours} ${hours === 1 ? "hour" : "hours"} before`
  return hours % 24 === 0 ? `Up to ${hours / 24} days before` : `Up to ${hours} hours before`
}

/** How long a booking may be, how close to another one, when it can be made, and how late a member can cancel it. */
export function RoomRules({
  rules,
  onChange,
  saved,
  byTheHour,
}: Readonly<{
  rules: BookingRules
  onChange: (rules: BookingRules) => void
  saved?: Pick<
    ResourceDto,
    "minDurationMin" | "maxDurationMin" | "cancellationHours" | "bookingGapMin" | "minNoticeHours" | "maxAdvanceDays"
  > | null
  /** The gap is only for rooms booked by the hour. */
  byTheHour: boolean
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
          <option value="">No limit (website: 1 hour)</option>
          {lengths(saved?.minDurationMin)}
        </SelectField>
        <SelectField
          name="maxDurationMin"
          label="Longest booking"
          value={rules.longest}
          onChange={(event) => onChange({ ...rules, longest: event.target.value })}
          problem={rulesProblem(rules)}
        >
          <option value="">No limit (website: 8 hours)</option>
          {lengths(saved?.maxDurationMin)}
        </SelectField>
        <SelectField
          name="minNoticeHours"
          label="Book at least"
          value={rules.notice}
          onChange={(event) => onChange({ ...rules, notice: event.target.value })}
          hint="For members and the website. You can always book later."
        >
          <option value="">Until it starts</option>
          {withSaved(NOTICE, saved?.minNoticeHours).map((hours) => (
            <option key={hours} value={hours}>{hoursBefore(hours)} before</option>
          ))}
        </SelectField>
        <SelectField
          name="maxAdvanceDays"
          label="Book at most"
          value={rules.ahead}
          onChange={(event) => onChange({ ...rules, ahead: event.target.value })}
          hint="For members and the website. You get a warning."
        >
          <option value="">No limit</option>
          {withSaved(AHEAD, saved?.maxAdvanceDays).map((days) => (
            <option key={days} value={days}>{daysAhead(days)} ahead</option>
          ))}
        </SelectField>
        {byTheHour && (
          <SelectField
            name="bookingGapMin"
            label="Free time between two bookings"
            value={rules.gap}
            onChange={(event) => onChange({ ...rules, gap: event.target.value })}
            hint="To clean or prepare the room. You get a warning when you book inside it."
            fieldClassName="sm:col-span-2"
          >
            <option value="">None</option>
            {withSaved(GAPS, saved?.bookingGapMin).map((minutes) => (
              <option key={minutes} value={minutes}>{duration(minutes)}</option>
            ))}
          </SelectField>
        )}
        <SelectField
          name="cancellationHours"
          label="Members can cancel"
          value={rules.cancel}
          onChange={(event) => onChange({ ...rules, cancel: event.target.value })}
          hint="You can always cancel for them."
          fieldClassName="sm:col-span-2"
        >
          {withSaved(CANCEL, saved?.cancellationHours).map((hours) => (
            <option key={hours} value={hours}>{noticeText(hours)}</option>
          ))}
        </SelectField>
      </div>
    </FormSection>
  )
}
