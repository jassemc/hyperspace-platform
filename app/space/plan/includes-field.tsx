"use client"

import type { AmenityDto, ResourceTypeDto } from "@/lib/service/HsService"
import { SelectField, TextField } from "@/components/form/fields"
import { TickList } from "@/components/form/tick-list"
import { Button } from "@/components/ui/button"
import { CREDIT_TYPES, newCredit, type CreditLine, type IncludeOption, type PlanIncludes } from "./plan-includes"

interface Loaded<T> {
  items: T[] | null
  failed: boolean
}

const asTicks = (options: IncludeOption[]) => options.map(({ value, label }) => ({ value, label }))

/** What everyone on the plan gets: what they may do, credits to spend, and amenities. */
export function IncludesField({
  value,
  onChange,
  options,
  amenities,
  types,
  paidOnce,
}: Readonly<{
  value: PlanIncludes
  onChange: (value: PlanIncludes) => void
  options: { allowed: IncludeOption[]; amenities: IncludeOption[] }
  amenities: Loaded<AmenityDto>
  types: Loaded<ResourceTypeDto>
  /** A one-time plan has no next payment to give credits again. */
  paidOnce: boolean
}>) {
  const { ticked, credits } = value
  // Two lists share the ticks, and each only knows its own.
  const tick = (own: IncludeOption[]) => (next: string[]) =>
    onChange({ ...value, ticked: [...ticked.filter((key) => !own.some((option) => option.value === key)), ...next] })
  const own = (list: IncludeOption[]) => ticked.filter((key) => list.some((option) => option.value === key))
  const change = (key: number, patch: Partial<CreditLine>) =>
    onChange({ ...value, credits: credits.map((credit) => (credit.key === key ? { ...credit, ...patch } : credit)) })
  const add = () => onChange({ ...value, credits: [...credits, { ...newCredit(Math.max(-1, ...credits.map(({ key }) => key)) + 1), renewal: paidOnce ? "once" : "per_cycle" }] })

  return (
    <>
      <TickList
        label="What the plan allows"
        name="allowed"
        options={asTicks(options.allowed)}
        empty=""
        value={own(options.allowed)}
        onChange={tick(options.allowed)}
      />

      <fieldset className="min-w-0">
        <legend className="text-lg font-bold">Credits to spend</legend>
        <p className="mt-1 text-sm text-muted-foreground">Bookings and check-ins use them up by themselves.</p>
        <div className="mt-3 grid gap-4">
          {credits.map((credit, index) => (
            <Credit
              key={credit.key}
              credit={credit}
              number={index + 1}
              types={types}
              paidOnce={paidOnce}
              onChange={(patch) => change(credit.key, patch)}
              onRemove={() => onChange({ ...value, credits: credits.filter(({ key }) => key !== credit.key) })}
            />
          ))}
          <Button type="button" variant="outline" size="touch" className="justify-self-start" onClick={add}>
            Add credits
          </Button>
        </div>
      </fieldset>

      <TickList
        label="Amenities"
        name="amenities"
        options={amenities.items || amenities.failed ? asTicks(options.amenities) : null}
        failed={amenities.failed}
        empty="There are no amenities yet. Add them under Set up."
        value={own(options.amenities)}
        onChange={tick(options.amenities)}
      />
    </>
  )
}

function Credit({
  credit,
  number,
  types,
  paidOnce,
  onChange,
  onRemove,
}: Readonly<{
  credit: CreditLine
  number: number
  types: Loaded<ResourceTypeDto>
  paidOnce: boolean
  onChange: (patch: Partial<CreditLine>) => void
  onRemove: () => void
}>) {
  const { key, type, amount, renewal, days, resourceTypeId } = credit
  // Room hours are spent by bookings, so only rooms that can be booked count.
  const rooms = types.items?.filter(({ id, canBook }) => canBook || id === resourceTypeId) ?? []
  return (
    <div role="group" aria-label={`Credits ${number}`} className="grid gap-4 rounded-lg border p-3.5 sm:grid-cols-2">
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
      <SelectField name={`credit-type-${key}`} label="Of what" value={type} onChange={(event) => onChange({ type: event.target.value })}>
        {CREDIT_TYPES.map(({ value, label }) => (
          <option key={value} value={value}>{label}</option>
        ))}
        {!CREDIT_TYPES.some(({ value }) => value === type) && <option value={type}>{type.replaceAll("_", " ")}</option>}
      </SelectField>
      <SelectField
        name={`credit-renewal-${key}`}
        label="Given"
        value={renewal}
        onChange={(event) => onChange({ renewal: event.target.value as CreditLine["renewal"] })}
      >
        {(!paidOnce || renewal === "per_cycle") && <option value="per_cycle">With every payment</option>}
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
      <Button
        type="button"
        variant="ghost"
        size="touch"
        aria-label={`Remove credits ${number}`}
        className="self-end justify-self-start text-destructive sm:col-start-2 sm:justify-self-end"
        onClick={onRemove}
      >
        Remove
      </Button>
    </div>
  )
}
