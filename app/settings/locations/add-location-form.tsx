"use client"

import { useRef, useState } from "react"
import { CalendarDays, Plus, X } from "lucide-react"
import { todayIn } from "@/components/booking/calendar/types"
import { DatePanel } from "@/components/pickers/date-panel"
import { CheckField, MoreFields, SelectField, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { WeekHours } from "@/components/form/week-hours"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ActionState } from "@/lib/action-state"
import type { LocationDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { createLocationAction, updateLocationAction } from "./actions"
import { daysText } from "./day-groups"
import { WEEK_DAYS } from "./location-meta"
import { closedDaysInOrder, closedDaysProblem, closedDaysText, hoursProblem, type ClosedDayRow } from "./opening-hours"

interface AddLocationFormProps {
  isOpen: boolean
  onClose: () => void
  editingLocation?: LocationDto | null
}

export function AddLocationForm(props: Readonly<AddLocationFormProps>) {
  return props.isOpen ? <LocationForm {...props} /> : null
}

const number = (value: number | undefined) => (value === undefined || value === null ? "" : String(value))

function LocationForm({ onClose, editingLocation: location }: Readonly<AddLocationFormProps>) {
  const [hours, setHours] = useState<WeeklyOpeningHoursDto>(() => location?.openingHours ?? {})
  const [closures, setClosures] = useState<ClosedDayRow[]>(() =>
    closedDaysInOrder(
      (location?.closedDays ?? []).map(({ from, to, description, occurrence }) => ({ from, to, description, yearly: occurrence === "yearly" }))
    )
  )
  const { save, pending, error } = useFormSave<ActionState>({
    action: location ? updateLocationAction : createLocationAction,
    done: location ? "Location saved" : "Location added",
    fallback: "The location could not be saved.",
    onClose,
  })
  const [name, setName] = useState(location?.name ?? "")
  const [city, setCity] = useState(location?.address?.city ?? "")
  const address = location?.address
  const openDays = daysText(WEEK_DAYS.filter((day) => hours[day]?.length))

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <TextField
            name="name"
            label="Name"
            placeholder="Bizerte"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={255}
            required
            data-autofocus
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="street" label="Street" defaultValue={address?.street} maxLength={255} fieldClassName="sm:col-span-2" autoComplete="off" />
            <TextField name="zip" label="Postal code" defaultValue={address?.zip} maxLength={20} autoComplete="off" />
            <TextField name="city" label="City" value={city} onChange={(event) => setCity(event.target.value)} maxLength={120} autoComplete="off" />
          </div>
          <CheckField name="active" defaultChecked={location?.active ?? true}>
            In use. Untick it to close this location without losing its history.
          </CheckField>
          <MoreFields label="Country and map">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="state" label="Region" defaultValue={address?.state} maxLength={120} autoComplete="off" />
              <TextField name="country" label="Country" defaultValue={address?.country} maxLength={120} autoComplete="off" />
              <TextField name="latitude" label="Latitude" type="number" step="any" min="-90" max="90" defaultValue={number(address?.latitude)} />
              <TextField name="longitude" label="Longitude" type="number" step="any" min="-180" max="180" defaultValue={number(address?.longitude)} />
            </div>
            <TextField
              name="formattedAddress"
              label="Address as one line"
              defaultValue={address?.formattedAddress}
              maxLength={500}
              hint="Shown in place of the parts above. If you change those, change this too."
            />
          </MoreFields>
        </>
      ),
    },
    {
      value: "hours",
      label: "Hours",
      content: (
        <>
          <div>
            <p className="text-lg font-bold">Opening hours</p>
            <p className="mt-1 mb-3 text-sm text-muted-foreground">Rooms can be booked in these hours, unless a room has its own.</p>
            <input type="hidden" name="openingHours" value={JSON.stringify(hours)} />
            <WeekHours hours={hours} onChange={setHours} daysOff="days off" />
          </div>
          <TimeZoneField value={location?.timezone ?? DEFAULT_TIMEZONE} />
        </>
      ),
    },
    {
      value: "days-off",
      label: "Days off",
      content: <ClosedDays rows={closures} onChange={setClosures} today={todayIn(location?.timezone ?? DEFAULT_TIMEZONE)} />,
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={location ? "Edit location" : "New location"}
      description="Where the rooms are, and when people can come."
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Name", value: name.trim(), empty: "No name yet" },
              { label: "City", value: city.trim(), empty: "No city yet" },
              { label: "Open", value: openDays, empty: "No opening hours yet" },
              { label: "Days off", value: closures.length > 0 && String(closures.length), empty: "None" },
            ]}
          />
          <SaveBlock
            label={location ? "Save changes" : "Add location"}
            pending={pending}
            missing={hoursProblem(hours) ?? closedDaysProblem(closures)}
            error={error}
          />
        </>
      }
    >
      {location && <input type="hidden" name="id" value={location.id} />}
    </FormDialog>
  )
}

function TimeZoneField({ value }: Readonly<{ value: string }>) {
  const zones = Intl.supportedValuesOf("timeZone")
  return (
    <SelectField name="timezone" label="Time zone" defaultValue={value} hint="Opening hours and bookings are read in this zone.">
      {!zones.includes(value) && <option value={value}>{value.replaceAll("_", " ")}</option>}
      {zones.map((zone) => (
        <option key={zone} value={zone}>{zone.replaceAll("_", " ")}</option>
      ))}
    </SelectField>
  )
}

/** Holidays and other days off. Posts `closedDays`. */
function ClosedDays({
  rows,
  onChange,
  today,
}: Readonly<{ rows: ClosedDayRow[]; onChange: (rows: ClosedDayRow[]) => void; today: string }>) {
  /** The day off whose dates are being picked. */
  const [picking, setPicking] = useState<number | null>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const change = (index: number, patch: Partial<ClosedDayRow>) =>
    onChange(rows.map((row, at) => (at === index ? { ...row, ...patch } : row)))
  const remove = (index: number) => {
    onChange(rows.filter((_, at) => at !== index))
    setPicking(null)
    // The button that was used goes away with the day off.
    requestAnimationFrame(() => addButton.current?.focus())
  }

  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-bold">Holidays and days off</legend>
      <p className="mt-1 text-sm text-muted-foreground">Closed on these days every year. A holiday that moves, or a closing for works, can be only once.</p>
      <input type="hidden" name="closedDays" value={JSON.stringify(rows)} />
      <div className="mt-3 grid">
        {rows.map((row, index) => {
          const name = row.description.trim() || "Day off"
          const text = row.from ? closedDaysText(row) : "Choose dates"
          return (
            <div key={index} role="group" aria-label={name} className="border-b py-2.5 first:border-t">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[15rem_minmax(0,1fr)_auto]">
                <button
                  type="button"
                  aria-expanded={picking === index}
                  aria-label={row.from ? `Change the dates: ${text}${row.yearly ? ", every year" : ", only once"}` : text}
                  onClick={() => setPicking(picking === index ? null : index)}
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl bg-secondary px-3.5 py-1.5 text-left leading-tight font-semibold outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <CalendarDays aria-hidden className="size-5 shrink-0 text-primary" />
                  <span>
                    {text}
                    {row.from && !row.yearly && <span className="block text-xs font-normal text-muted-foreground">Only once</span>}
                  </span>
                </button>
                <Input
                  name={`closedDescription-${index}`}
                  aria-label="Reason"
                  placeholder="Reason, like Independence Day"
                  value={row.description}
                  onChange={(event) => change(index, { description: event.target.value })}
                  maxLength={255}
                  className="order-last col-span-2 h-11 sm:order-none sm:col-span-1 md:text-base"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${name}`}
                  className="size-11 text-muted-foreground"
                  onClick={() => remove(index)}
                >
                  <X aria-hidden className="size-4" />
                </Button>
              </div>
              {picking === index && (
                <DatePanel
                  range={row.from ? { from: row.from, to: row.to || null } : null}
                  status={!row.from ? "Click the day, or the first of several." : `${text}, ${row.yearly ? "every year" : "only once"}.${row.to ? "" : " Click a last day if it is longer."}`}
                  today={today}
                  onPick={({ from, to }) => change(index, { from, to: to ?? "" })}
                  onRemove={() => change(index, { from: "", to: "" })}
                  onClose={() => setPicking(null)}
                >
                  <CheckField checked={!row.yearly} onChange={(event) => change(index, { yearly: !event.target.checked })} className="mt-1 border-t">
                    Only once, not every year
                  </CheckField>
                </DatePanel>
              )}
            </div>
          )
        })}
        <Button
          ref={addButton}
          type="button"
          variant="outline"
          size="touch"
          className="mt-3 justify-self-start"
          onClick={() => {
            onChange([...rows, { from: "", to: "", description: "", yearly: true }])
            setPicking(rows.length)
          }}
        >
          <Plus aria-hidden className="size-4" />
          Add a day off
        </Button>
      </div>
    </fieldset>
  )
}
