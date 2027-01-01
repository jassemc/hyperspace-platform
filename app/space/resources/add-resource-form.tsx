"use client"

import { useCallback, useState } from "react"
import { toast } from "sonner"
import { CheckField, Field, SelectField, TextArea, TextField } from "@/components/form/fields"
import { FormDialog, type FormTab } from "@/components/form/form-dialog"
import { chooseFirst } from "@/components/form/missing"
import { SlugField } from "@/components/form/slug-field"
import { SaveBlock, SummaryFacts } from "@/components/form/summary"
import { useFormSave } from "@/components/form/use-form-save"
import { useList } from "@/components/form/use-list"
import { getListAmenities, getListLocations, getListPlans, getListResourceRates, getListResourceTypes } from "@/lib/service"
import type { AmenityDto, AvailabilityPeriodDto, LocationDto, PlanDto, ResourceDto, ResourceRateDto, ResourceTypeDto, WeeklyOpeningHoursDto } from "@/lib/service/HsService"
import { DEFAULT_TIMEZONE } from "@/lib/timezone"
import { createResourceAction, type RoomState, updateResourceAction } from "./actions"
import { priceFact } from "./card-facts"
import { ownHoursProblem } from "./own-hours"
import { roomChoicesAction } from "./panel-data"
import { RoomDates } from "./room-dates"
import { RoomFormAmenities } from "./room-form-amenities"
import { RoomFormPhoto, useRoomPhoto } from "./room-form-photo"
import { childChanges, type RoomChoice } from "./room-form-place"
import { RoomFormPlans } from "./room-form-plans"
import { RoomFormPrices } from "./room-form-prices"
import { RoomFormRelatives } from "./room-form-relatives"
import { lostText, partOfNote, sectionsOf, typeChangeNote, typeHint, whatIsSent } from "./room-form-sections"
import { RoomHours } from "./room-hours"
import { type BookingRules, RoomRules, rulesProblem } from "./room-rules"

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
const loadRooms = async () => {
  const results = await roomChoicesAction()
  if (!results) throw new Error("The rooms could not be loaded")
  return { results }
}
const loadPlans = () => getListPlans({ ...PAGE, status: "active" })

/** The room is there without its photo, so the form closes and says so. */
async function addRoom(previous: RoomState, data: FormData): Promise<RoomState> {
  const state = await createResourceAction(previous, data)
  if (state.photoProblem) toast.error("Its photo could not be saved. Add it again with Edit.", { description: state.photoProblem })
  return state
}

export function AddResourceForm(props: Readonly<AddResourceFormProps>) {
  return props.isOpen ? <ResourceForm {...props} /> : null
}

function ResourceForm({ onClose, editingResource: room, startType }: Readonly<AddResourceFormProps>) {
  const [name, setName] = useState(room?.name ?? "")
  const [chosenLocationId, setLocationId] = useState(room?.locationId ?? "")
  const [typeId, setTypeId] = useState(room?.resourceTypeId ?? startType?.id ?? "")
  const [capacity, setCapacity] = useState(String(room?.capacity ?? 1))
  /** Also those picked for another type, in case the type is changed back. */
  const [pickedRates, setPickedRates] = useState<ResourceRateDto[]>(room?.rates ?? [])
  const [amenityIds, setAmenityIds] = useState(() => (room?.amenities ?? []).map(({ id }) => id))
  const [planIds, setPlanIds] = useState(room?.targetPlanIds ?? [])
  const [followsSpace, setFollowsSpace] = useState(!room?.bookingTimes)
  /** Null until they are changed: until then they start as those of the space. */
  const [ownHours, setOwnHours] = useState<WeeklyOpeningHoursDto | null>(room?.bookingTimes ?? null)
  const [parentId, setParentId] = useState(room?.parentId ?? null)
  /** Null until they are changed: until then what is inside stays as it is. */
  const [changedChildIds, setChildIds] = useState<string[] | null>(null)
  const photo = useRoomPhoto(room?.imageUrl)
  const [periods, setPeriods] = useState<AvailabilityPeriodDto[]>(room?.availability ?? [])
  const [rules, setRules] = useState<BookingRules>({
    shortest: String(room?.minDurationMin ?? ""),
    longest: String(room?.maxDurationMin ?? ""),
    cancel: String(room?.cancellationHours ?? 0),
    gap: String(room?.bookingGapMin ?? ""),
    notice: String(room?.minNoticeHours ?? ""),
    ahead: String(room?.maxAdvanceDays ?? ""),
  })
  const locations = useList<LocationDto>(loadLocations)
  const types = useList<ResourceTypeDto>(loadTypes)
  const amenities = useList<AmenityDto>(loadAmenities)
  const plans = useList<PlanDto>(loadPlans)
  const loadRates = useCallback(() => getListResourceRates({ ...PAGE, resourceTypeId: typeId }), [typeId])
  const rates = useList<ResourceRateDto>(typeId ? loadRates : null)
  const rooms = useList<RoomChoice>(loadRooms)
  // A room goes by the name of its type, which can be changed here.
  const typeLabel =
    types.items?.find(({ id }) => id === typeId)?.name ??
    (room ? room.resourceType?.name : typeId === startType?.id ? startType?.name : undefined)
  const { save, pending, error } = useFormSave<RoomState>({
    action: room ? updateResourceAction : addRoom,
    // Its card leaves the page of the old type, so this says where it went.
    done:
      room && typeId !== room.resourceTypeId
        ? `Saved. ${room.name} is now under ${typeLabel ?? "its new type"}.`
        : `${typeLabel ?? "Room"} ${room ? "saved" : "added"}`,
    problems: {
      availability_periods_invalid: "Two of the dates it can be used overlap.",
      resource_slug_taken: "Another room already has this slug.",
      resource_parent_invalid: "A room cannot be inside itself, also not through another one. Check the linked rooms.",
    },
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
  const type = types.items?.find(({ id }) => id === typeId) ?? (typeId === room?.resourceTypeId ? room.resourceType : undefined)
  const hours = ownHours ?? location?.openingHours ?? {}

  const hadInside = room ? (rooms.items ?? []).filter((one) => one.parentId === room.id).map(({ id }) => id) : []
  const childIds = changedChildIds ?? hadInside
  const inside = childChanges(hadInside, childIds)
  const parent = rooms.items?.find(({ id }) => id === parentId)
  const parentName = parent?.name
  const partOf = partOfNote(parent && { name: parent.name, type: types.items?.find(({ id }) => id === parent.resourceTypeId) })

  const typeName = type?.name ?? "This type"
  const sections = sectionsOf({ type, typeId, room })
  const sent = whatIsSent({
    type,
    typeId,
    room,
    rates: pickedRates,
    planIds,
    activePlanIds: plans.items?.map(({ id }) => id) ?? null,
    ownHours: !followsSpace,
  })
  const lost = lostText(sent.lost, typeName)
  const firstPrice = priceFact(pickedRates.filter(({ resourceTypeId }) => resourceTypeId === typeId))
  const planNames = plans.items
    ?.filter(({ id }) => sent.planIds.includes(id))
    .toSorted((a, b) => a.priceHt - b.priceHt)
    .map(({ name: label }) => label)

  const tabs: FormTab[] = [
    {
      value: "details",
      label: "Details",
      content: (
        <>
          <RoomFormPhoto photo={photo} />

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
              hint={
                types.failed
                  ? "The room types could not be loaded. Close the form and open it again."
                  : type
                    ? [typeHint(type), typeChangeNote(room?.resourceType, type)].filter(Boolean).join(" ")
                    : !typeId && "Choose it first. It decides whether you fill in prices or plans."
              }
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
                onChange={(event) => {
                  setLocationId(event.target.value)
                  // What was picked is somewhere else. What it had moves along, as far as it goes.
                  setParentId(null)
                  setChildIds(null)
                }}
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
            <SlugField slug={room?.slug} name={name} placeholder="meeting_room_2" />
          </div>

          <Field id="description" label="Description" hint="The website shows it with the room.">
            <TextArea id="description" name="description" defaultValue={room?.description ?? ""} maxLength={2000} />
          </Field>
          <div>
            <CheckField name="hidden" defaultChecked={room?.hidden} aria-describedby="hidden-hint">
              Hide it from the website
            </CheckField>
            <p id="hidden-hint" className="text-sm text-muted-foreground">Staff can still see and book it.</p>
          </div>
        </>
      ),
    },
    ...(sections.prices === "hidden"
      ? []
      : [
          {
            value: "prices",
            label: "Prices",
            ticked: sent.rateIds.length,
            content: (
              <RoomFormPrices
                typeId={typeId}
                typeName={typeName}
                listed={rates.items}
                failed={rates.failed}
                saved={room?.rates ?? []}
                leftover={sections.prices === "leftover"}
                picked={pickedRates}
                onChange={setPickedRates}
              />
            ),
          },
        ]),
    ...(sections.plans === "hidden"
      ? []
      : [
          {
            value: "plans",
            label: "Plans",
            ticked: sent.planIds.length,
            content: (
              <RoomFormPlans
                typeName={typeName}
                listed={plans.items}
                failed={plans.failed}
                sameType={rooms.failed ? null : rooms.items?.filter(({ resourceTypeId }) => resourceTypeId === typeId)}
                savedIds={room?.targetPlanIds ?? []}
                leftover={sections.plans === "leftover"}
                partOf={partOf}
                picked={planIds}
                onChange={setPlanIds}
              />
            ),
          },
        ]),
    {
      value: "amenities",
      label: "Amenities",
      ticked: amenityIds.length,
      content: (
        <RoomFormAmenities
          listed={amenities.items}
          failed={amenities.failed}
          saved={room?.amenities ?? []}
          picked={amenityIds}
          onChange={setAmenityIds}
        />
      ),
    },
    {
      value: "relatives",
      label: "Linked rooms",
      ticked: childIds.length + (parentId ? 1 : 0),
      content: (
        <RoomFormRelatives
          listed={rooms.items}
          failed={rooms.failed}
          roomId={room?.id}
          locationId={locationId}
          parentId={parentId}
          onParent={setParentId}
          childIds={childIds}
          onChildren={setChildIds}
        />
      ),
    },
    {
      value: "hours",
      // Without hours of its own, only the dates are left.
      label: sections.hours === "hidden" ? "Dates" : "Hours",
      content: (
        <>
          {sections.hours !== "hidden" && (
            <RoomHours
              location={location}
              loading={!locations.items}
              failed={locations.failed}
              followsSpace={followsSpace}
              onFollow={setFollowsSpace}
              hours={hours}
              onChange={setOwnHours}
            />
          )}
          {sections.hours === "leftover" && (
            <p className="text-sm text-muted-foreground">
              {typeName} is not booked by time, so its own hours are not used. Choose “Same as the space” to take them off.
            </p>
          )}
          <RoomDates periods={periods} onChange={setPeriods} timeZone={timeZone} />
        </>
      ),
    },
    // Only what is booked by time has rules for a booking.
    ...(sections.hours === "used"
      ? [
          {
            value: "rules",
            label: "Rules",
            content: <RoomRules rules={rules} onChange={setRules} saved={room} byTheHour={type?.bookingMode === "hourly"} />,
          },
        ]
      : []),
  ]

  return (
    <FormDialog
      tabs={tabs}
      title={room ? `Edit ${room.resourceType?.name ?? "room"}` : `New ${typeLabel ?? "room"}`}
      description="A room, a desk or anything else people use in the space."
      onClose={onClose}
      onSubmit={(data) => {
        photo.addTo(data)
        save(data)
      }}
      aside={
        <>
          <SummaryFacts
            facts={[
              { label: "Name", value: name.trim(), empty: "No name yet" },
              { label: "Type", value: type?.name },
              { label: "People", value: Number(capacity) > 0 && String(Number(capacity)) },
              ...(sections.prices === "hidden" ? [] : [{ label: "Price", value: firstPrice && <FactText {...firstPrice} />, empty: "None yet" }]),
              ...(sections.plans === "hidden"
                ? []
                : [{ label: "Plans", value: planNames ? planNames.join(", ") : sent.planIds.length > 0 && String(sent.planIds.length), empty: "None yet" }]),
              ...(parentId ? [{ label: "Part of", value: parentName ?? "The room it has now" }] : []),
              ...(childIds.length > 0 ? [{ label: "Inside it", value: `${childIds.length} ${childIds.length === 1 ? "room" : "rooms"}` }] : []),
            ]}
          />
          <div className="lg:mt-auto">
            <div role="status">{lost && <p className="mb-3 text-sm font-semibold">{lost}</p>}</div>
            <SaveBlock
              label={room ? "Save changes" : `Add ${typeLabel ?? "room"}`}
              pending={pending}
              missing={
                chooseFirst([!typeId && "a room type", !locationId && "a location"]) ??
                (sections.hours !== "hidden" && !followsSpace ? ownHoursProblem(hours) : null) ??
                (sections.hours === "used" ? rulesProblem(rules) : null) ??
                (photo.preparing ? "The photo is not ready yet." : null)
              }
              error={error}
            />
          </div>
        </>
      }
    >
      {room && <input type="hidden" name="id" value={room.id} />}
      {sent.rateIds.map((id) => (
        <input key={id} type="hidden" name="rateIds" value={id} />
      ))}
      {sent.planIds.map((id) => (
        <input key={id} type="hidden" name="targetPlanIds" value={id} />
      ))}
      {amenityIds.map((id) => (
        <input key={id} type="hidden" name="amenityIds" value={id} />
      ))}
      {parentId !== (room?.parentId ?? null) && <input type="hidden" name="parentId" value={parentId ?? ""} />}
      {inside.added.map((id) => (
        <input key={id} type="hidden" name="addChildIds" value={id} />
      ))}
      {inside.removed.map((id) => (
        <input key={id} type="hidden" name="removeChildIds" value={id} />
      ))}
      {sent.clearHours && <input type="hidden" name="bookingTimes" value="null" />}
    </FormDialog>
  )
}

function FactText({ value, note }: Readonly<{ value: string; note: string | null }>) {
  return (
    <>
      {value}
      {note && <span className="block text-sm font-normal text-muted-foreground">{note}</span>}
    </>
  )
}
