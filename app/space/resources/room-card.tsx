"use client"

import { AmenityIcon } from "@/components/amenity-icon"
import { useNow } from "@/components/booking/calendar/use-now"
import { HiddenMark } from "@/components/cards/hidden-mark"
import { FactLines, Zone } from "@/components/cards/parts"
import { FoldCard } from "@/components/cards/fold-card"
import { useBookingForm } from "@/components/shell/booking-form"
import type { ResourceDto } from "@/lib/service/HsService"
import { plansFact, priceFact, roomDay, roomHolder, soldPlans, todayFact, type Clock } from "./card-facts"
import { ResourceRowActions } from "./resource-row-actions"
import { RoomDetails } from "./room-details"
import { DayBar, RoomPhoto, RoomStatus } from "./room-parts"

/** The same person as on the booking page. */
function PersonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4.5"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  )
}

interface LiveProps {
  room: ResourceDto
  clock: Clock
}

/** What the front desk asks first: is it free today, who has it, or which plans it comes with. */
function Now({ room, clock }: Readonly<LiveProps>) {
  const now = useNow() || clock.renderedAt
  const day = roomDay(room)
  if (day) {
    const { value, note } = todayFact(day, now)
    return (
      <Zone label="Today">
        {day.closed ? (
          <FactLines value={value} note={note ?? "No bookings"} />
        ) : (
          <>
            <p className="pb-1.5 font-bold">
              {value}
              <span className="sr-only">. {note}</span>
            </p>
            <DayBar day={day} now={now} caption={note} />
          </>
        )}
      </Zone>
    )
  }
  if (room.resourceType?.canAssign) {
    const nobody = { value: "Nobody", note: room.active && room.status === "available" ? "Free to give" : null }
    return (
      <Zone label="Who has it">
        <FactLines {...(roomHolder(room, clock.today) ?? nobody)} />
      </Zone>
    )
  }
  const plans = plansFact(soldPlans(room))
  if (plans) {
    return (
      <Zone label="Comes with a plan">
        <FactLines value={plans.names} note={null} />
      </Zone>
    )
  }
  return null
}

/** Its own price, or that of the plans it comes with. */
function Price({ room }: Readonly<Pick<LiveProps, "room">>) {
  const own = room.resourceType?.canBook ? priceFact(room.rates ?? []) : null
  const fact =
    own ??
    plansFact(soldPlans(room))?.price ??
    (room.parentId ? { value: "With its office", note: null } : { value: "None set", note: null })
  return (
    <Zone label="Price">
      <FactLines {...fact} />
    </Zone>
  )
}

const AMENITIES_SHOWN = 4

/** The first things it comes with, in one quiet line. */
function AmenityLine({ amenities }: Readonly<Pick<ResourceDto, "amenities">>) {
  const more = amenities.length - AMENITIES_SHOWN
  return (
    <ul aria-label="Comes with" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
      {amenities.slice(0, AMENITIES_SHOWN).map(({ id, name, icon }) => (
        <li key={id} className="inline-flex items-center gap-1.5">
          <AmenityIcon icon={icon} className="size-4 shrink-0 text-primary" />
          {name}
        </li>
      ))}
      {more > 0 && <li>{more} more</li>}
    </ul>
  )
}

/**
 * One room of the list: what it is, and under the line how today looks or who
 * has it, and what it costs. A click opens the rest under that.
 */
export function RoomCard({
  room,
  clock,
  typeName,
  open,
  onToggle,
  canManage,
  onEdit,
  busy,
}: Readonly<{
  room: ResourceDto
  clock: Clock
  typeName?: string
  open: boolean
  onToggle: () => void
  canManage: boolean
  onEdit: (room: ResourceDto) => void
  /** Being read again, so it may be out of date. */
  busy?: boolean
}>) {
  const { active, amenities = [], capacity, description, hidden, id, name, resourceType } = room
  const { openForm, loading, bookingForm } = useBookingForm({ resourceId: id, resourceName: name })
  return (
    <>
      <FoldCard
        id={id}
        title={name}
        open={open}
        onToggle={onToggle}
        tag={<RoomStatus room={room} />}
        media={<RoomPhoto room={room} />}
        meta={
          <>
            {typeName ?? resourceType?.name}
            <span className="inline-flex items-center gap-1">
              <PersonIcon />
              <span className="tabular-nums">{capacity}</span>
              <span className="sr-only">{capacity === 1 ? "seat" : "seats"}</span>
            </span>
            {hidden && <HiddenMark />}
          </>
        }
        closed={
          (description || amenities.length > 0) && (
            <>
              {description && <p className="line-clamp-1 max-w-prose wrap-anywhere">{description}</p>}
              {amenities.length > 0 && <AmenityLine amenities={amenities} />}
            </>
          )
        }
        opened={
          <>
            {description && <p className="whitespace-pre-wrap wrap-anywhere">{description}</p>}
            {hidden && <p className="text-muted-foreground">Hidden from the website and from staff who are not admins.</p>}
          </>
        }
        facts={
          <div className="grid gap-x-5 gap-y-2 @md:grid-cols-[minmax(0,1fr)_11rem] @4xl:grid-cols-[minmax(0,1fr)_16rem]">
            <Now room={room} clock={clock} />
            <div className="@md:col-start-2">
              <Price room={room} />
            </div>
          </div>
        }
        menu={
          <ResourceRowActions
            resource={room}
            canManage={canManage}
            onBook={active && resourceType?.canBook ? openForm : undefined}
            onEdit={onEdit}
            busy={busy || loading}
          />
        }
      >
        <RoomDetails room={room} today={clock.today} />
      </FoldCard>
      {bookingForm}
    </>
  )
}
