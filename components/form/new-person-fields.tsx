"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import type { Customer } from "./customer-picker"
import { personWithAction } from "./customer-search"
import type { MemberSegment } from "@/lib/service/HsService"
import { SelectField, TextField } from "./fields"
import { isWholeEmail, samePhone, type NewPerson } from "./new-person"
import { SEGMENT_OPTIONS } from "./segments"

type Contact = "phone" | "email"

/** Who already has this phone or email, looked up a moment after it is typed. */
function useKnownPerson(contact: Contact, value: string): Customer | null {
  const [found, setFound] = useState<{ value: string; person: Customer | null } | null>(null)
  const wanted = value.trim()
  const complete = contact === "email" ? isWholeEmail(wanted) : samePhone(wanted, wanted)

  useEffect(() => {
    if (!complete) return
    let cancelled = false
    const timer = setTimeout(() => {
      personWithAction(contact, wanted)
        // Only a hint: the API refuses an email that is taken.
        .catch(() => null)
        .then((person) => !cancelled && setFound({ value: wanted, person }))
    }, 400)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [contact, wanted, complete])

  return complete && found?.value === wanted ? found.person : null
}

/** The few things needed to add someone together with what they came for. */
export function NewPersonFields({
  label,
  person,
  askSegment = false,
  onChange,
  onChoose,
  onBack,
}: Readonly<{
  label: string
  person: NewPerson
  /** Posts `newPersonSegment`, for `postedSegment`. */
  askSegment?: boolean
  onChange: (person: NewPerson) => void
  /** They were on record after all. */
  onChoose: (customer: Customer) => void
  onBack: () => void
}>) {
  const ref = useRef<HTMLDivElement>(null)
  // The search that had the focus is gone; go on with the first thing to type.
  useEffect(() => {
    const inputs = [...(ref.current?.querySelectorAll("input") ?? [])]
    inputs.find(({ value }) => !value)?.focus()
  }, [])

  const byEmail = useKnownPerson("email", person.email)
  const byPhone = useKnownPerson("phone", person.phone)
  const known = byEmail ?? byPhone
  const set = (part: Partial<NewPerson>) => onChange({ ...person, ...part })

  return (
    <div ref={ref} role="group" aria-label={`New ${label.toLowerCase()}`} className="min-w-0 sm:col-span-full">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <p className="text-lg font-bold">New person</p>
        <Button type="button" variant="ghost" size="touch" className="text-primary" onClick={onBack}>
          Search instead
        </Button>
      </div>
      <div className="mt-2 grid gap-5 rounded-lg border bg-secondary p-3.5 sm:grid-cols-3">
        <TextField name="newPersonName" label="Full name" value={person.fullName} onChange={(event) => set({ fullName: event.target.value })} maxLength={255} autoComplete="off" className="bg-background" />
        <TextField name="newPersonPhone" label="Phone" type="tel" value={person.phone} onChange={(event) => set({ phone: event.target.value })} maxLength={30} autoComplete="off" className="bg-background" />
        <TextField name="newPersonEmail" label="Email" type="email" value={person.email} onChange={(event) => set({ email: event.target.value })} autoComplete="off" className="bg-background" />
        {askSegment && (
          <SelectField
            name="newPersonSegment"
            label="Occupation"
            hint="A student starts on a ticket."
            value={person.segment ?? ""}
            onChange={(event) => set({ segment: event.target.value as MemberSegment | "" })}
            className="bg-background"
          >
            <option value="">Not known</option>
            {SEGMENT_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </SelectField>
        )}
        <div role="status" className="text-sm text-muted-foreground sm:col-span-full">
          {known ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <p className="font-semibold text-foreground">
                {known.title} already has this {byEmail ? "email" : "phone number"}.
              </p>
              <Button type="button" variant="outline" size="touch" onClick={() => onChoose(known)}>
                Choose {known.title}
              </Button>
            </div>
          ) : (
            <p>A phone number or an email is enough. They are added when you save.</p>
          )}
        </div>
      </div>
    </div>
  )
}
