"use client"

import { useCallback, useState } from "react"
import { RATE_INTERVAL_LABELS } from "@/app/billing/resource-rates/rate-meta"
import { Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { TickList } from "@/components/form/tick-list"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import type { ActionState } from "@/lib/action-state"
import { formatPriceHt } from "@/lib/format"
import { getListAmenities, getListLocations, getListPlans, getListResourceRates, getListResourceTypes } from "@/lib/service"
import type { AmenityDto, AvailabilityPeriodDto, LocationDto, PlanDto, ResourceDto, ResourceRateDto, ResourceTypeDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { createResourceAction, updateResourceAction } from "./actions"
import { ownHoursProblem } from "./own-hours"
import { ResourceImage } from "./resource-image"
import { RoomDates } from "./room-dates"
import { RoomHours } from "./room-hours"

interface AddResourceFormProps {
  isOpen: boolean
  onClose: () => void
  editingResource?: ResourceDto | null
  /** What a new room starts as: the type of the page it is added from. */
  startType?: { id: string; name: string }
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
  detail: `${RATE_INTERVAL_LABELS[rate.intervalType]}${rate.isWeekendRate ? ", weekends" : ""}`,
  amount: formatPriceHt(rate.priceHt),
})

export function AddResourceForm(props: Readonly<AddResourceFormProps>) {
  return props.isOpen ? <ResourceForm {...props} /> : null
}

function ResourceForm({ onClose, editingResource: room, startType }: Readonly<AddResourceFormProps>) {
  const [name, setName] = useState(room?.name ?? "")
  const [chosenLocationId, setLocationId] = useState(room?.locationId ?? "")
  const [typeId, setTypeId] = useState(room?.resourceTypeId ?? startType?.id ?? "")
  const [capacity, setCapacity] = useState(String(room?.capacity ?? 1))
  const [rateIds, setRateIds] = useState(() => (room?.rates ?? []).map(({ id }) => id))
  const [amenityIds, setAmenityIds] = useState(() => (room?.amenities ?? []).map(({ id }) => id))
  const [planIds, setPlanIds] = useState(room?.targetPlanIds ?? [])
  const [followsSpace, setFollowsSpace] = useState(!room?.bookingTimes)
  /** Null until they are changed: until then they start as those of the space. */
  const [ownHours, setOwnHours] = useState<WeeklyOpeningHoursDto | null>(room?.bookingTimes ?? null)
  const [periods, setPeriods] = useState<AvailabilityPeriodDto[]>(room?.availability ?? [])
  const locations = useList<LocationDto>(loadLocations)
  const types = useList<ResourceTypeDto>(loadTypes)
  const amenities = useList<AmenityDto>(loadAmenities)
  const plans = useList<PlanDto>(loadPlans)
  const loadRates = useCallback(() => getListResourceRates({ ...PAGE, resourceTypeId: typeId }), [typeId])
  const rates = useList<ResourceRateDto>(typeId ? loadRates : null)
  // A new room goes by the name of its type, which can still be changed in the form.
  const newName = types.items?.find(({ id }) => id === typeId)?.name ?? (typeId === startType?.id ? startType?.name : undefined)
  const { save, pending, error } = useFormSave<ActionState>({
    action: room ? updateResourceAction : createResourceAction,
    done: room ? "Room saved" : `${newName ?? "Room"} added`,
    problems: { availability_periods_invalid: "Two of the dates it can be used overlap." },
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

  // An archived plan is left out of the list, and so not counted.
  const offeredPlans = planIds.filter((id) => !plans.items || plans.items.some((plan) => plan.id === id)).length

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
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
              {!room && startType && !types.items?.some(({ id }) => id === startType.id) && (
                <option value={startType.id}>{startType.name}</option>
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

          {room && <ResourceImage resourceId={room.id} imageUrl={room.imageUrl} />}
        </>
      ),
    },
    {
      value: "prices",
      label: "Prices",
      ticked: usedRates,
      content: typeId ? (
        <TickList
          label="Prices"
          hint="What people can pay for it."
          name="rateIds"
          options={rates.items?.map(rateOption) ?? null}
          own={ownRates}
          failed={rates.failed}
          empty="This room type has no prices yet. Add them under Billing."
          value={rateIds}
          onChange={setRateIds}
        />
      ) : (
        <div>
          <p className="text-lg font-bold">Prices</p>
          <p className="mt-1 text-sm text-muted-foreground">Choose a room type to see its prices.</p>
        </div>
      ),
    },
    {
      value: "amenities",
      label: "Amenities",
      ticked: amenityIds.length,
      content: (
        <TickList
          label="What it has"
          name="amenityIds"
          options={amenities.items?.map(amenityOption) ?? null}
          own={room?.amenities?.map(amenityOption)}
          failed={amenities.failed}
          empty="There are no amenities yet. Add them under Space."
          value={amenityIds}
          onChange={setAmenityIds}
        />
      ),
    },
    {
      value: "plans",
      label: "Plans",
      ticked: offeredPlans,
      content: (
        <TickList
          label="Comes with these plans"
          hint="The website shows the room with them, and you can give it to someone on one of them. Nothing is given out by itself."
          name="targetPlanIds"
          options={plans.items?.map(({ id, name: label, category }) => ({ value: id, label, group: category?.name })) ?? null}
          // An archived plan is refused, so only a list that is not there keeps the old ticks.
          own={plans.items ? undefined : room?.targetPlanIds.map((id) => ({ value: id, label: plans.failed ? "A plan ticked before" : "…" }))}
          failed={plans.failed}
          empty="There are no plans yet. Add them under Billing."
          value={planIds}
          onChange={setPlanIds}
        />
      ),
    },
    {
      value: "hours",
      label: "Hours",
      content: (
        <>
          {bookedByTime ? (
            <RoomHours
              location={location}
              loading={!locations.items}
              failed={locations.failed}
              followsSpace={followsSpace}
              onFollow={setFollowsSpace}
              hours={hours}
              onChange={setOwnHours}
            />
          ) : (
            <div>
              <p className="text-lg font-bold">Opening hours</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {type
                  ? `${type.name} is not booked by time, so it has no hours of its own. Members come in when their plan allows it.`
                  : "Choose a room type first. Only rooms booked by time have hours of their own."}
              </p>
            </div>
          )}

          <RoomDates periods={periods} onChange={setPeriods} timeZone={timeZone} />
        </>
      ),
    },
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={room ? "Edit room" : `New ${newName ?? "room"}`}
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
            label={room ? "Save changes" : `Add ${newName ?? "room"}`}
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
    </FormDialog>
  )
}
