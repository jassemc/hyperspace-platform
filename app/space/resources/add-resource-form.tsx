"use client"

import { useCallback, useState } from "react"
import { RATE_INTERVAL_LABELS } from "@/app/billing/resource-rates/rate-meta"
import { weekLines } from "@/app/settings/locations/week"
import { CheckField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { TickList } from "@/components/form/tick-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { WeekHours } from "@/components/form/week-hours"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ActionState } from "@/lib/action-state"
import { formatPriceHt } from "@/lib/format"
import { getListAmenities, getListLocations, getListPlans, getListResourceRates, getListResourceTypes } from "@/lib/service"
import type { AmenityDto, AvailabilityPeriodDto, LocationDto, PlanDto, ResourceDto, ResourceRateDto, ResourceTypeDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { toWallClock, wallClockToUtcMs } from "@/lib/slots"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { createResourceAction, updateResourceAction } from "./actions"
import { ownHoursProblem } from "./own-hours"
import { ResourceImage } from "./resource-image"

interface AddResourceFormProps {
  isOpen: boolean
  onClose: () => void
  editingResource?: ResourceDto | null
}

const PAGE = { limit: 100, offset: 0, sort: "ASC" as const }
const loadLocations = () => getListLocations(PAGE)
const loadTypes = () => getListResourceTypes(PAGE)
const loadAmenities = () => getListAmenities(PAGE)
const loadPlans = () => getListPlans({ ...PAGE, status: "active" })

const amenityOption = ({ id, name }: AmenityDto) => ({ value: id, label: name })
const rateOption = (rate: ResourceRateDto) => ({
  value: rate.id,
  label: rate.name,
  detail: `${formatPriceHt(rate.priceHt)} ${RATE_INTERVAL_LABELS[rate.intervalType].toLowerCase()}${rate.isWeekendRate ? ", weekends" : ""}`,
})

export function AddResourceForm(props: Readonly<AddResourceFormProps>) {
  return props.isOpen ? <ResourceForm {...props} /> : null
}

function ResourceForm({ onClose, editingResource: room }: Readonly<AddResourceFormProps>) {
  const [name, setName] = useState(room?.name ?? "")
  const [chosenLocationId, setLocationId] = useState(room?.locationId ?? "")
  const [typeId, setTypeId] = useState(room?.resourceTypeId ?? "")
  const [capacity, setCapacity] = useState(String(room?.capacity ?? 1))
  const [rateIds, setRateIds] = useState(() => (room?.rates ?? []).map(({ id }) => id))
  const [amenityIds, setAmenityIds] = useState(() => (room?.amenities ?? []).map(({ id }) => id))
  const [planIds, setPlanIds] = useState(room?.targetPlanIds ?? [])
  const [followsSpace, setFollowsSpace] = useState(!room?.bookingTimes)
  /** Null until they are changed: until then they start as those of the space. */
  const [ownHours, setOwnHours] = useState<WeeklyOpeningHoursDto | null>(room?.bookingTimes ?? null)
  const locations = useList<LocationDto>(loadLocations)
  const types = useList<ResourceTypeDto>(loadTypes)
  const amenities = useList<AmenityDto>(loadAmenities)
  const plans = useList<PlanDto>(loadPlans)
  const loadRates = useCallback(() => getListResourceRates({ ...PAGE, resourceTypeId: typeId }), [typeId])
  const rates = useList<ResourceRateDto>(typeId ? loadRates : null)
  const { save, pending, error } = useFormSave<ActionState>({
    action: room ? updateResourceAction : createResourceAction,
    done: room ? "Room saved" : "Room added",
    problems: { availability_periods_invalid: "The times it can be used overlap, or one ends before it starts." },
    fallback: "The room could not be saved.",
    onClose,
  })

  // A closed location takes no new rooms. With one left there is nothing to ask.
  const open = locations.items?.filter(({ id, active }) => active || id === room?.locationId)
  const only = open?.length === 1 ? open[0] : null
  const locationId = chosenLocationId || only?.id || ""
  const askLocation = !only || locationId !== only.id
  const location = locations.items?.find(({ id }) => id === locationId)
  const timeZone = location?.timezone ?? DEFAULT_TIMEZONE
  // A rate belongs to one room type, so the old ones are not offered for a new type.
  const ownRates = typeId === room?.resourceTypeId ? (room.rates ?? []).map(rateOption) : []
  const offeredRates = [...(rates.items?.map(rateOption) ?? []), ...ownRates]
  const usedRates = new Set(offeredRates.filter(({ value }) => rateIds.includes(value)).map(({ value }) => value)).size
  const type = types.items?.find(({ id }) => id === typeId) ?? (typeId === room?.resourceTypeId ? room.resourceType : undefined)
  // Desks and offices follow the plan of whoever has them, not hours of their own.
  const bookedByTime = Boolean(type?.canBook)
  const hours = ownHours ?? location?.openingHours ?? {}

  return (
    <FormDialog
      title={room ? "Edit room" : "New room"}
      description="A room, a desk or anything else people use in the space."
      onClose={onClose}
      onSubmit={save}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Name", value: name.trim(), empty: "No name yet" },
              { label: "Type", value: type?.name },
              { label: "People", value: Number(capacity) > 0 && String(Number(capacity)) },
              { label: "Prices", value: usedRates > 0 && String(usedRates), empty: "None" },
            ]}
          />
          <SaveBlock
            label={room ? "Save changes" : "Add room"}
            pending={pending}
            missing={
              chooseFirst([!typeId && "a room type", !locationId && "a location"]) ??
              (bookedByTime && !followsSpace ? ownHoursProblem(hours) : null)
            }
            error={error}
          />
        </>
      }
    >
      {room && <input type="hidden" name="id" value={room.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          name="name"
          label="Name"
          placeholder="Carthage"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={255}
          required
          data-autofocus
        />
        <SelectField
          name="resourceTypeId"
          label="Room type"
          value={typeId}
          onChange={(event) => setTypeId(event.target.value)}
          hint={types.failed ? "The room types could not be loaded. Close the form and open it again." : null}
        >
          <option value="">{types.items || types.failed ? "Choose a room type" : "Loading…"}</option>
          {room && !types.items?.some(({ id }) => id === room.resourceTypeId) && (
            <option value={room.resourceTypeId}>{room.resourceType?.name ?? "The type it has now"}</option>
          )}
          {types.items?.map(({ id, name: label }) => (
            <option key={id} value={id}>{label}</option>
          ))}
        </SelectField>
        <TextField
          name="capacity"
          label="How many people"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          required
        />
        {askLocation ? (
          <SelectField
            name="locationId"
            label="Location"
            value={locationId}
            onChange={(event) => setLocationId(event.target.value)}
            hint={locations.failed ? "The locations could not be loaded. Close the form and open it again." : null}
          >
            <option value="">{locations.items || locations.failed ? "Choose a location" : "Loading…"}</option>
            {room && !locations.items?.some(({ id }) => id === room.locationId) && <option value={room.locationId}>The location it has now</option>}
            {open?.map(({ id, name: label }) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </SelectField>
        ) : (
          <input type="hidden" name="locationId" value={locationId} />
        )}
      </div>

      <Field id="description" label="Description" hint="The website shows it with the room.">
        <TextArea id="description" name="description" defaultValue={room?.description ?? ""} maxLength={2000} />
      </Field>

      {typeId ? (
        <TickList
          label="Prices"
          hint="What people can pay for it."
          name="rateIds"
          options={rates.items?.map(rateOption) ?? null}
          own={ownRates}
          failed={rates.failed}
          empty="This room type has no prices yet. Add them under Set up."
          value={rateIds}
          onChange={setRateIds}
        />
      ) : (
        <div>
          <p className="text-lg font-bold">Prices</p>
          <p className="mt-1 text-sm text-muted-foreground">Choose a room type to see its prices.</p>
        </div>
      )}

      <TickList
        label="What it has"
        name="amenityIds"
        options={amenities.items?.map(amenityOption) ?? null}
        own={room?.amenities?.map(amenityOption)}
        failed={amenities.failed}
        empty="There are no amenities yet. Add them under Set up."
        value={amenityIds}
        onChange={setAmenityIds}
      />

      <TickList
        label="Comes with these plans"
        hint="The website shows the room with them, and you can give it to someone on one of them. Nothing is given out by itself."
        name="targetPlanIds"
        options={plans.items?.map(({ id, name: label, category }) => ({ value: id, label, detail: category?.name })) ?? null}
        // An archived plan is refused, so only a list that is not there keeps the old ticks.
        own={plans.items ? undefined : room?.targetPlanIds.map((id) => ({ value: id, label: plans.failed ? "A plan ticked before" : "…" }))}
        failed={plans.failed}
        empty="There are no plans yet. Add them under Set up."
        value={planIds}
        onChange={setPlanIds}
      />

      {bookedByTime && (
        <fieldset className="min-w-0">
          <legend className="text-lg font-bold">Opening hours</legend>
          <CheckField checked={followsSpace} onChange={(event) => setFollowsSpace(event.target.checked)}>
            Use the space&apos;s opening hours
          </CheckField>
          {followsSpace ? (
            <>
              <input type="hidden" name="bookingTimes" value="null" />
              <SpaceHours location={location} loading={!locations.items} failed={locations.failed} />
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Only for this room. It still closes on the days off of the space.</p>
              <WeekHours name="bookingTimes" hours={hours} onChange={setOwnHours} />
            </>
          )}
        </fieldset>
      )}

      <UseTimes start={room?.availability ?? []} timeZone={timeZone} />

      {room && <ResourceImage resourceId={room.id} imageUrl={room.imageUrl} />}
    </FormDialog>
  )
}

/** What following the space means, to read only. */
function SpaceHours({ location, loading, failed }: Readonly<{ location: LocationDto | undefined; loading: boolean; failed: boolean }>) {
  if (!location) {
    const why = failed ? "The hours could not be loaded." : loading ? "Loading…" : "Choose a location to see its hours."
    return <p className="text-sm text-muted-foreground">{why}</p>
  }
  return (
    <dl className="grid gap-1 text-sm text-muted-foreground">
      {weekLines(location.openingHours ?? {}).map(({ days, hours }) => (
        <div key={days} className="flex flex-wrap gap-x-2">
          <dt>{days}</dt>
          <dd className="tabular-nums">{hours}</dd>
        </div>
      ))}
    </dl>
  )
}

/** When it can be used at all. Posts `availability` as instants: the server's own clock is in another zone. */
function UseTimes({ start, timeZone }: Readonly<{ start: AvailabilityPeriodDto[]; timeZone: string }>) {
  const [periods, setPeriods] = useState<AvailabilityPeriodDto[]>(start)
  const change = (index: number, patch: Partial<AvailabilityPeriodDto>) =>
    setPeriods(periods.map((period, at) => (at === index ? { ...period, ...patch } : period)))
  const local = (instant: string | null | undefined) => (instant ? toWallClock(instant, timeZone) : "")
  const instant = (typed: string) =>
    typed ? new Date(wallClockToUtcMs(typed.slice(0, 10), typed.slice(11, 16), timeZone)).toISOString() : ""

  return (
    <fieldset className="min-w-0">
      <legend className="text-lg font-bold">When it can be used</legend>
      <p className="mt-1 text-sm text-muted-foreground">
        {periods.length === 0 ? "Always, within the opening hours." : "Only in these times, within the opening hours."}
      </p>
      <input type="hidden" name="availability" value={JSON.stringify(periods)} />
      <div className="mt-2 grid gap-4">
        {periods.map((period, index) => (
          <div key={index} className="grid items-end gap-4 rounded-lg border p-3.5 sm:grid-cols-[1fr_1fr_auto]">
            <Field id={`availableFrom-${index}`} label="From">
              <Input
                id={`availableFrom-${index}`}
                type="datetime-local"
                required
                value={local(period.startDate)}
                onChange={(event) => change(index, { startDate: instant(event.target.value) })}
                className="h-11 md:text-base"
              />
            </Field>
            <Field id={`availableTo-${index}`} label="Until, if it ends">
              <Input
                id={`availableTo-${index}`}
                type="datetime-local"
                min={local(period.startDate)}
                value={local(period.endDate)}
                onChange={(event) => change(index, { endDate: instant(event.target.value) || null })}
                className="h-11 md:text-base"
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="touch"
              className="justify-self-start text-destructive"
              onClick={() => setPeriods(periods.filter((_, at) => at !== index))}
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
          onClick={() => setPeriods([...periods, { startDate: "", endDate: null }])}
        >
          {periods.length === 0 ? "Limit the time" : "Add another time"}
        </Button>
      </div>
    </fieldset>
  )
}
