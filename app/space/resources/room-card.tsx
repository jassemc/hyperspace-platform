"use client"

import { Suspense, use, useId, type ReactNode } from "react"
import { ChevronDown, EyeOff } from "lucide-react"
import { AmenityIcon } from "@/components/amenity-icon"
import { useNow } from "@/components/booking/calendar/use-now"
import { useBookingForm } from "@/components/shell/booking-form"
import { Skeleton } from "@/components/ui/skeleton"
import type { ResourceDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { priceFact, todayFact, type Fact, type PageFacts } from "./card-facts"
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

function Zone({ label, className, children }: Readonly<{ label: string; className?: string; children: ReactNode }>) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

function FactLines({ value, note }: Readonly<Fact>) {
  return (
    <>
      <p className="font-bold wrap-anywhere">{value}</p>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </>
  )
}

const FAILED: Fact = { value: "Could not load", note: null }

interface LiveProps {
  room: ResourceDto
  facts: Promise<PageFacts>
}

/** What the front desk asks first: is it free today, who has it, or which plans it comes with. */
function Now({ room, facts }: Readonly<LiveProps>) {
  const { renderedAt, rooms } = use(facts)
  const now = useNow() || renderedAt
  const { day, holder, plans } = rooms[room.id] ?? {}
  if (day) {
    if (day === "failed") return <Zone label="Today"><FactLines {...FAILED} /></Zone>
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
  if (holder !== undefined) {
    const nobody = { value: "Nobody", note: room.active && room.status === "available" ? "Free to give" : null }
    return (
      <Zone label="Who has it">
        <FactLines {...(holder === "failed" ? FAILED : (holder ?? nobody))} />
      </Zone>
    )
  }
  if (plans) {
    return (
      <Zone label="Comes with a plan">
        <FactLines {...(plans === "failed" ? FAILED : { value: plans.names, note: null })} />
      </Zone>
    )
  }
  return null
}

/** Its own price, or that of the plans it comes with. */
function Price({ room, facts }: Readonly<LiveProps>) {
  const { plans } = use(facts).rooms[room.id] ?? {}
  const own = room.resourceType?.canBook ? priceFact(room.rates ?? []) : null
  const fact =
    own ??
    (plans === "failed" ? FAILED : plans?.price) ??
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
  facts,
  typeName,
  open,
  onToggle,
  canManage,
  onEdit,
  busy,
}: Readonly<{
  room: ResourceDto
  facts: Promise<PageFacts>
  typeName?: string
  open: boolean
  onToggle: () => void
  canManage: boolean
  onEdit: (room: ResourceDto) => void
  /** Being read again, so it may be out of date. */
  busy?: boolean
}>) {
  const detailsId = useId()
  const { active, amenities = [], capacity, description, hidden, id, name, resourceType } = room
  const { openForm, loading, bookingForm } = useBookingForm({ resourceId: id, resourceName: name })
  return (
    <article className={cn("rounded-xl border bg-background text-base", open ? "border-primary" : "hover:border-primary")}>
      {/* The button of the name covers this part, so a click anywhere on it opens the card. */}
      <div className="relative grid grid-cols-[5rem_minmax(0,1fr)_auto] gap-x-3 gap-y-3 p-2.5 @2xl:grid-cols-[9rem_minmax(0,1fr)_auto] @4xl:grid-cols-[14rem_minmax(0,1fr)_auto] @2xl:gap-x-5">
        <div className="relative min-h-20 overflow-hidden rounded-lg @2xl:row-span-2 @2xl:min-h-28">
          <RoomPhoto room={room} />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <div className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="min-w-0">
              <button
                type="button"
                data-room={id}
                aria-expanded={open}
                aria-controls={detailsId}
                onClick={onToggle}
                className="cursor-pointer rounded-sm text-left text-xl leading-snug font-bold wrap-anywhere after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-foreground"
              >
                {name}
              </button>
            </h2>
            <RoomStatus room={room} />
          </div>
          <p className="flex flex-wrap items-center gap-x-3 text-muted-foreground">
            {typeName ?? resourceType?.name}
            <span className="inline-flex items-center gap-1">
              <PersonIcon />
              <span className="tabular-nums">{capacity}</span>
              <span className="sr-only">{capacity === 1 ? "seat" : "seats"}</span>
            </span>
            {hidden && (
              // Above the button that covers the card, so that pointing at it says what it means.
              <span title="Hidden from the website" className="relative z-10">
                <EyeOff aria-hidden="true" className="size-4.5" />
                <span className="sr-only">Hidden from the website</span>
              </span>
            )}
          </p>
          {open ? (
            <div className="max-w-prose space-y-1.5">
              {description && <p className="whitespace-pre-wrap wrap-anywhere">{description}</p>}
              {hidden && <p className="text-muted-foreground">Hidden from the website and from staff who are not admins.</p>}
            </div>
          ) : (
            // A phone has no room for these until the card is open.
            <div className="hidden max-w-full space-y-1.5 @2xl:block">
              {description && <p className="line-clamp-1 max-w-prose wrap-anywhere">{description}</p>}
              {amenities.length > 0 && <AmenityLine amenities={amenities} />}
            </div>
          )}
        </div>
        {/* Open, the rows below say this in full. */}
        {!open && (
          <div className="col-span-3 grid gap-x-5 gap-y-2 border-t pt-3 @md:grid-cols-[minmax(0,1fr)_11rem] @4xl:grid-cols-[minmax(0,1fr)_16rem] @2xl:col-span-2 @2xl:col-start-2">
            <Suspense fallback={<Skeleton className="h-14" />}>
              <Now room={room} facts={facts} />
            </Suspense>
            <div className="@md:col-start-2">
              <Suspense fallback={<Skeleton className="h-14" />}>
                <Price room={room} facts={facts} />
              </Suspense>
            </div>
          </div>
        )}
        <div className="col-start-3 row-start-1 flex flex-col items-center @2xl:flex-row @2xl:items-start">
          <div className="relative z-10">
            <ResourceRowActions
              resource={room}
              canManage={canManage}
              onBook={active && resourceType?.canBook ? openForm : undefined}
              onEdit={onEdit}
              busy={busy || loading}
            />
          </div>
          <span className="grid size-11 place-items-center">
            <ChevronDown
              aria-hidden="true"
              className={cn("size-5 transition-transform motion-reduce:transition-none", open && "rotate-180")}
            />
          </span>
        </div>
      </div>
      <div id={detailsId} hidden={!open}>
        {open && <RoomDetails room={room} facts={facts} />}
      </div>
      {bookingForm}
    </article>
  )
}
