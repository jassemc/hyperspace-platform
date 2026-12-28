"use client"

import { useRef } from "react"
import { flushSync } from "react-dom"
import { DoorOpen, Laptop, Plus, X } from "lucide-react"
import { SelectField, TextField } from "@/components/form/fields"
import { FormSection } from "@/components/form/form-section"
import { Button } from "@/components/ui/button"
import type { ResourceTypeDto } from "@/lib/service/HsService"
import { CREDIT_TYPES, type CreditLine, newCredit } from "./plan-includes"

interface Types {
  items: ResourceTypeDto[] | null
  failed: boolean
}

const ICONS: Record<string, typeof Laptop> = { half_day: Laptop, room_hour: DoorOpen }

const creditName = (type: string) => CREDIT_TYPES.find(({ value }) => value === type)?.label ?? type.replaceAll("_", " ")

/** What people can use without paying again: half days of coworking and hours in rooms. */
export function PlanFormCredits({
  credits,
  onChange,
  types,
  repeats,
}: Readonly<{
  credits: CreditLine[]
  onChange: (credits: CreditLine[]) => void
  types: Types
  /** A one-time plan has no next payment to give credits again. */
  repeats: boolean
}>) {
  const section = useRef<HTMLDivElement>(null)
  const focus = (selector: string) => section.current?.querySelector<HTMLElement>(selector)?.focus()

  const add = (type: string) => {
    const key = Math.max(-1, ...credits.map((credit) => credit.key)) + 1
    flushSync(() => onChange([...credits, { ...newCredit(key), type, renewal: repeats ? "per_cycle" : "once" }]))
    focus(`[name=credit-amount-${key}]`)
  }
  const remove = (key: number) => {
    flushSync(() => onChange(credits.filter((credit) => credit.key !== key)))
    focus("[data-add]")
  }

  return (
    <div ref={section}>
      <FormSection
        title="Credits to spend"
        hint="Bookings and check-ins use them up, so people do not pay for those."
        message={credits.length === 0 ? "This plan gives no credits." : null}
      >
        <div className="mt-4 grid gap-4">
          {credits.map((credit) => (
            <Credit
              key={credit.key}
              credit={credit}
              types={types}
              repeats={repeats}
              onChange={(patch) => onChange(credits.map((one) => (one.key === credit.key ? { ...one, ...patch } : one)))}
              onRemove={() => remove(credit.key)}
            />
          ))}
          <div className="flex flex-wrap gap-2">
            {CREDIT_TYPES.map(({ value, label }) => (
              <Button key={value} type="button" variant="outline" size="touch" data-add onClick={() => add(value)}>
                <Plus aria-hidden="true" />
                <span className="sr-only">Add </span>
                {label}
              </Button>
            ))}
          </div>
        </div>
      </FormSection>
    </div>
  )
}

function Credit({
  credit,
  types,
  repeats,
  onChange,
  onRemove,
}: Readonly<{
  credit: CreditLine
  types: Types
  repeats: boolean
  onChange: (patch: Partial<CreditLine>) => void
  onRemove: () => void
}>) {
  const { key, type, amount, renewal, days, resourceTypeId } = credit
  const Icon = ICONS[type]
  // Room hours are spent by bookings, so only rooms that can be booked count.
  const rooms = types.items?.filter(({ id, canBook }) => canBook || id === resourceTypeId) ?? []
  return (
    <div role="group" aria-label={creditName(type)} className="rounded-xl border">
      <div className="flex items-center gap-3 border-b py-1.5 pr-1.5 pl-4">
        {Icon && <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />}
        <p className="min-w-0 flex-1 font-bold first-letter:uppercase">{creditName(type)}</p>
        <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0" aria-label={`Remove ${creditName(type)}`} onClick={onRemove}>
          <X aria-hidden="true" />
        </Button>
      </div>
      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <TextField
          name={`credit-amount-${key}`}
          label="How many"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={amount}
          onChange={(event) => onChange({ amount: event.target.value })}
          required
        />
        <SelectField
          name={`credit-renewal-${key}`}
          label="Given"
          value={renewal}
          onChange={(event) => onChange({ renewal: event.target.value as CreditLine["renewal"] })}
        >
          {(repeats || renewal === "per_cycle") && <option value="per_cycle">With every payment</option>}
          <option value="once">Once, at the start</option>
        </SelectField>
        <TextField
          name={`credit-days-${key}`}
          label="Valid for, in days"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={days}
          placeholder={renewal === "per_cycle" ? "Until the next payment" : "No end"}
          onChange={(event) => onChange({ days: event.target.value })}
        />
        {type === "room_hour" && (
          <SelectField
            name={`credit-room-${key}`}
            label="Good for"
            value={resourceTypeId}
            onChange={(event) => onChange({ resourceTypeId: event.target.value })}
            hint={types.failed ? "The room types could not be loaded. Close the form and open it again to choose one." : null}
          >
            <option value="">Every room that can be booked</option>
            {resourceTypeId && !rooms.some(({ id }) => id === resourceTypeId) && <option value={resourceTypeId}>The room type it has now</option>}
            {rooms.map(({ id, name }) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </SelectField>
        )}
      </div>
    </div>
  )
}
