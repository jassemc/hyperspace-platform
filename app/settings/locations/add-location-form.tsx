"use client"

import { useState } from "react"
import { CheckField, DayField, MoreFields, SelectField, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { SaveBlock } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ActionState } from "@/lib/action-state"
import type { LocationDto, TimeWindowDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { createLocationAction, updateLocationAction } from "./actions"
import { DAY_LABELS, WEEK_DAYS, type WeekDay } from "./location-meta"
import { hoursProblem, type ClosedDayRow } from "./opening-hours"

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
    (location?.closedDays ?? []).map(({ from, to, description, occurrence }) => ({ from, to, description, yearly: occurrence === "yearly" }))
  )
  const { save, pending, error } = useFormSave<ActionState>({
    action: location ? updateLocationAction : createLocationAction,
    done: location ? "Location saved" : "Location added",
    fallback: "The location could not be saved.",
    onClose,
  })
  const address = location?.address
  const wrongHours = hoursProblem(hours)

  return (
    <FormDialog
      small
      title={location ? "Edit location" : "New location"}
      onClose={onClose}
      onSubmit={save}
      aside={<SaveBlock label={location ? "Save changes" : "Add location"} pending={pending} missing={wrongHours} error={error} />}
    >
      {location && <input type="hidden" name="id" value={location.id} />}
      <TextField name="name" label="Name" placeholder="Bizerte" defaultValue={location?.name} maxLength={255} required data-autofocus />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField name="street" label="Street" defaultValue={address?.street} maxLength={255} fieldClassName="sm:col-span-2" autoComplete="off" />
        <TextField name="zip" label="Postal code" defaultValue={address?.zip} maxLength={20} autoComplete="off" />
        <TextField name="city" label="City" defaultValue={address?.city} maxLength={120} autoComplete="off" />
      </div>

      <WeekHours hours={hours} onChange={setHours} />
      <ClosedDays rows={closures} onChange={setClosures} />

      <CheckField name="active" defaultChecked={location?.active ?? true}>
        In use. Untick it to close this location without losing its history.
      </CheckField>

      <MoreFields label="Time zone, country and map">
        <TimeZoneField value={location?.timezone ?? DEFAULT_TIMEZONE} />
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

/** Posts `openingHours`. A ticked day is open, and can have a break. */
function WeekHours({ hours, onChange }: Readonly<{ hours: WeeklyOpeningHoursDto; onChange: (hours: WeeklyOpeningHoursDto) => void }>) {
  const setDay = (day: WeekDay, windows: TimeWindowDto[]) => onChange({ ...hours, [day]: windows })
  /** A new day opens like the last open one before it, so a normal week is quick to fill. */
  const usual = (day: WeekDay): TimeWindowDto[] => {
    const before = WEEK_DAYS.slice(0, WEEK_DAYS.indexOf(day)).reverse().find((other) => hours[other]?.length)
    return before ? hours[before]!.map((window) => ({ ...window })) : [{ open: "09:00", close: "18:00" }]
  }

  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-bold">Opening hours</legend>
      <input type="hidden" name="openingHours" value={JSON.stringify(hours)} />
      <div className="mt-2">
        {WEEK_DAYS.map((day) => {
          const windows = hours[day] ?? []
          const setTime = (index: number, patch: Partial<TimeWindowDto>) =>
            setDay(day, windows.map((window, at) => (at === index ? { ...window, ...patch } : window)))
          return (
            <div key={day} className="grid items-start gap-x-4 border-b py-1.5 sm:grid-cols-[9rem_1fr]">
              <CheckField checked={windows.length > 0} onChange={(event) => setDay(day, event.target.checked ? usual(day) : [])}>
                {DAY_LABELS[day]}
              </CheckField>
              {windows.length === 0 ? (
                <p className="hidden min-h-11 content-center text-muted-foreground sm:grid">Closed</p>
              ) : (
                <div className="grid gap-2">
                  {windows.map((window, index) => (
                    <div key={index} className="flex flex-wrap items-center gap-2">
                      <Input
                        type="time"
                        required
                        value={window.open}
                        onChange={(event) => setTime(index, { open: event.target.value })}
                        aria-label={`${DAY_LABELS[day]}, opens${index > 0 ? " again" : ""}`}
                        className="h-11 w-32 md:text-base"
                      />
                      <span aria-hidden>to</span>
                      <Input
                        type="time"
                        required
                        value={window.close}
                        onChange={(event) => setTime(index, { close: event.target.value })}
                        aria-label={`${DAY_LABELS[day]}, closes${index > 0 ? " again" : ""}`}
                        className="h-11 w-32 md:text-base"
                      />
                      {index > 0 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="touch"
                          aria-label={`Remove the second time on ${DAY_LABELS[day]}`}
                          onClick={() => setDay(day, windows.filter((_, at) => at !== index))}
                        >
                          Remove
                        </Button>
                      ) : (
                        windows.length === 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="touch"
                            className="text-primary"
                            aria-label={`Add a break on ${DAY_LABELS[day]}`}
                            onClick={() => setDay(day, [window, { open: "", close: "" }])}
                          >
                            Add a break
                          </Button>
                        )
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}

/** Holidays and other days off. Posts `closedDays`. */
function ClosedDays({ rows, onChange }: Readonly<{ rows: ClosedDayRow[]; onChange: (rows: ClosedDayRow[]) => void }>) {
  const change = (index: number, patch: Partial<ClosedDayRow>) =>
    onChange(rows.map((row, at) => (at === index ? { ...row, ...patch } : row)))

  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-bold">Holidays and days off</legend>
      <input type="hidden" name="closedDays" value={JSON.stringify(rows)} />
      <div className="mt-2 grid gap-4">
        {rows.map((row, index) => (
          <div key={index} role="group" aria-label={row.description || "Day off"} className="grid gap-4 rounded-lg border p-3.5 sm:grid-cols-2">
            <TextField
              name={`closedDescription-${index}`}
              label="Reason"
              placeholder="Independence Day"
              value={row.description}
              onChange={(event) => change(index, { description: event.target.value })}
              maxLength={255}
              fieldClassName="sm:col-span-2"
            />
            <DayField
              label="First day closed"
              name={`closedFrom-${index}`}
              value={row.from}
              onChange={(from) => change(index, { from, to: row.to && row.to < from ? "" : row.to })}
              placeholder="Choose a day"
            />
            <DayField
              label="Last day closed"
              name={`closedTo-${index}`}
              value={row.to}
              onChange={(to) => change(index, { to })}
              min={row.from}
              placeholder="Same day"
              clearable
            />
            <CheckField checked={row.yearly} onChange={(event) => change(index, { yearly: event.target.checked })}>
              Every year
            </CheckField>
            <Button
              type="button"
              variant="ghost"
              size="touch"
              className="justify-self-start text-destructive sm:justify-self-end"
              onClick={() => onChange(rows.filter((_, at) => at !== index))}
            >
              Remove
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="touch"
          className="justify-self-start"
          onClick={() => onChange([...rows, { from: "", to: "", description: "", yearly: false }])}
        >
          Add a day off
        </Button>
      </div>
    </fieldset>
  )
}
