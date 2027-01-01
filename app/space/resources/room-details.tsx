"use client"

import { STATUS_TONES } from "@/components/status-tag"
import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { weekLines } from "@/app/settings/locations/week"
import { assignmentState } from "@/components/assignments/assignment-state"
import { RoomHolders } from "@/components/assignments/room-holders"
import { cardLink, CardFoot, CardRow, Facts, PriceList } from "@/components/cards/parts"
import { useNow } from "@/components/booking/calendar/use-now"
import { NamedIcon } from "@/components/named-icon"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDate, formatTimeOfDay } from "@/lib/format"
import { roomUrl } from "@/lib/navigation-config"
import type { ResourceDto, ResourceRelativeDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { nobodyFact, planTiles, roomDay, roomHolder, roomsInside, soldPlans, todayFact, type RoomDay } from "./card-facts"
import { openRoomAction } from "./panel-data"
import { RoomHolds } from "./hold-form"
import { ownHolds } from "./holds"
import { RoomBlocks } from "./room-blocks"
import { bookingLength, daysAhead, duration, freeTimes, hoursBefore, priceTiles } from "./room-facts"
import { statusLook } from "./resource-status"
import { AmenityTags, RoomStatus } from "./room-parts"

/** The day drawn hour by hour, with who is in the room. The lists under it say the same. */
function Timeline({ day: board, now }: Readonly<{ day: RoomDay; now: number }>) {
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), board.timeZone)
  const place = (ms: number) => ((ms - board.startMs) / (board.endMs - board.startMs)) * 100
  const passed = place(now)
  return (
    <div aria-hidden="true">
      <div className="relative h-12 overflow-hidden rounded-md bg-tint">
        {board.hours.slice(1).map((hour) => (
          <span key={hour} className="absolute inset-y-0 w-px bg-background" style={{ left: `${place(hour)}%` }} />
        ))}
        {board.closures.map((closure) => (
          <span
            key={closure.id}
            className="absolute inset-y-1 flex items-center overflow-hidden rounded-sm bg-blue-950 text-sm text-white"
            style={{ left: `${place(closure.startMs)}%`, width: `${place(closure.endMs) - place(closure.startMs)}%` }}
          >
            <span className="truncate px-2">Blocked, {closure.reason}</span>
          </span>
        ))}
        {board.blocks.map(({ id, name, left, width, waiting }) => (
          <span
            key={id}
            className={cn(
              "absolute inset-y-1 flex min-w-1 items-center overflow-hidden rounded-sm text-sm font-bold",
              waiting ? "bg-waiting text-foreground" : "bg-primary text-primary-foreground",
            )}
            style={{ left: `${left}%`, width: `${width}%` }}
          >
            <span className="truncate px-2">{name}</span>
          </span>
        ))}
        {passed >= 0 && passed <= 100 && (
          <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{ left: `${passed}%` }} />
        )}
      </div>
      <div className="relative h-6 pt-1 text-xs text-muted-foreground tabular-nums">
        {board.hours.map((hour, index) => (
          <span
            key={hour}
            // Every other hour where there is little room.
            className={cn("absolute", index > 0 && "-translate-x-1/2", index % 2 === 1 && "hidden @2xl:block")}
            style={{ left: `${place(hour)}%` }}
          >
            {at(hour)}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Is it free, who comes today, and what can still be booked. */
function Today({ room, day }: Readonly<{ room: ResourceDto; day: RoomDay }>) {
  const now = useNow()
  const { blocks, closures, open } = day
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), day.timeZone)
  const span = ({ startMs, endMs }: { startMs: number; endMs: number }) => `${at(startMs)} to ${at(endMs)}`
  const free = freeTimes(open, [...blocks, ...closures], now, room.minDurationMin ?? 0)
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <p className="text-lg font-bold">{now > 0 && todayFact(day, now).value}</p>
        <Link href={`/booking/bookings?view=calendar&resourceId=${room.id}`} prefetch={false} className={cardLink}>
          See its calendar
        </Link>
      </div>
      {(!day.closed || blocks.length > 0) && (
        <>
          <div className="pt-3 pb-4">
            <Timeline day={day} now={now} />
          </div>
          <div className="grid gap-x-5 gap-y-4 @2xl:grid-cols-2">
            <div>
              <h4 className="pb-1 text-sm text-muted-foreground">Bookings</h4>
              {blocks.length === 0 ? (
                <p className="font-bold">None today</p>
              ) : (
                <ul className="space-y-1.5">
                  {blocks
                    .toSorted((a, b) => a.startMs - b.startMs)
                    .map((block) => (
                      <li key={block.id} className={cn("flex gap-4", block.endMs <= now && "text-muted-foreground")}>
                        <span className="shrink-0 tabular-nums">{span(block)}</span>
                        <span className="min-w-0 font-bold wrap-anywhere">
                          {block.name}
                          {block.waiting && (
                            <span className="ml-2 inline-block rounded-md bg-waiting px-1.5 text-sm text-foreground">Waits for an answer</span>
                          )}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </div>
            <div>
              <h4 className="pb-1 text-sm text-muted-foreground">Still free today</h4>
              {free.length === 0 ? (
                <p className="font-bold">Nothing left</p>
              ) : (
                <ul className="space-y-1.5">
                  {free.map((one) => (
                    <li key={one.startMs} className="font-bold tabular-nums">
                      {span(one)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </>
  )
}

/** The card of a room on the page of its type. */
const cardOf = ({ id, typeSlug }: ResourceRelativeDto) => roomUrl(id, typeSlug)

/** The room around this one, with a link to its own card. */
function Around({ room }: Readonly<{ room: ResourceRelativeDto }>) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
        <NamedIcon icon={room.typeIcon} className="size-5" />
      </span>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <Link href={cardOf(room)} prefetch={false} className="font-bold text-primary wrap-anywhere hover:underline">
          {room.name}
        </Link>
        <RoomStatus room={room} />
        <p className="w-full text-sm text-muted-foreground">{room.typeName}</p>
      </div>
    </div>
  )
}

/** A room inside this one: its colour and the word under its name say how it stands. */
function InsideCard({ room, label }: Readonly<{ room: ResourceRelativeDto; label: string }>) {
  const { tone, text } = statusLook(room)
  return (
    <Link
      href={cardOf(room)}
      prefetch={false}
      title={room.name}
      className="group flex h-full items-stretch overflow-hidden rounded-lg border bg-background hover:border-primary"
    >
      <span aria-hidden="true" className={cn("grid w-11 shrink-0 place-items-center @2xl:w-14", STATUS_TONES[tone])}>
        <NamedIcon icon={room.typeIcon} className="size-5 @2xl:size-6" />
      </span>
      <span className="min-w-0 flex-1 px-3 py-2.5">
        <span className="block font-bold wrap-anywhere group-hover:text-primary">{label}</span>
        <span className={cn("block text-sm", STATUS_TONES[tone], "bg-transparent")}>{text}</span>
      </span>
      <ChevronRight
        aria-hidden="true"
        className="mr-3 hidden size-4 shrink-0 self-center text-muted-foreground group-hover:text-primary @2xl:block"
      />
    </Link>
  )
}

/** The rooms inside this one, by type, each a small card that opens its own. */
function Inside({ rooms }: Readonly<{ rooms: ResourceRelativeDto[] }>) {
  return (
    <div className="space-y-5">
      {roomsInside(rooms).map((group) => (
        <div key={group.typeId}>
          <h4 className="pb-2.5 font-bold">
            {group.typeName} <span className="font-normal text-muted-foreground tabular-nums">{group.rooms.length}</span>
          </h4>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2 @2xl:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] @2xl:gap-2.5">
            {group.rooms.map(({ label, ...one }) => (
              <li key={one.id}>
                <InsideCard room={one} label={label} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/**
 * Everything about a room that its closed card leaves out. The list brought
 * most of it; who had it before and what is around it are read on opening.
 */
export function RoomDetails({ room, today }: Readonly<{ room: ResourceDto; today: string }>) {
  const [read, setRead] = useState<{ of: ResourceDto; full: ResourceDto | null } | null>(null)

  // The row is a new object after every refresh, which follows each change made here.
  useEffect(() => {
    let stale = false
    // A moment later: React runs this twice in development, and the first run is dropped before it asks.
    const start = setTimeout(() => {
      openRoomAction(room.id).then(
        (full) => !stale && setRead({ of: room, full }),
        () => !stale && setRead({ of: room, full: null }),
      )
    })
    return () => {
      stale = true
      clearTimeout(start)
    }
  }, [room])

  const full = read?.of === room ? read.full : null
  const failed = read?.of === room && !read.full
  const latest = full ?? room
  const day = roomDay(latest)
  const holder = roomHolder(latest, today)
  const { active, amenities, imageUrl, resourceType } = room
  const canBook = Boolean(resourceType?.canBook)
  const holders = latest.assignments?.filter(({ resourceId }) => resourceId === room.id) ?? []
  const holds = ownHolds(latest, today)
  const heldNow = holds.some((hold) => assignmentState(hold, today) === "now")
  // A desk nobody has of its own may still go with its office.
  const { value, note } = holder ?? nobodyFact(latest)
  const office = [value, note].filter(Boolean).join(". ")
  const plans = planTiles(soldPlans(room))
  const length = bookingLength(room.minDurationMin, room.maxDurationMin)
  const prices = priceTiles(room.rates ?? [])
  const rules = [
    ...(room.bookingTimes ? weekLines(room.bookingTimes) : []).map(({ days, hours }) => ({ id: days, label: days, value: hours })),
    ...(length ? [{ id: "length", label: "One booking", value: length }] : []),
    ...(room.minNoticeHours ? [{ id: "notice", label: "Book at least", value: `${hoursBefore(room.minNoticeHours)} before` }] : []),
    ...(room.maxAdvanceDays ? [{ id: "ahead", label: "Book at most", value: `${daysAhead(room.maxAdvanceDays)} ahead` }] : []),
    ...(room.bookingGapMin && resourceType?.bookingMode === "hourly"
      ? [{ id: "gap", label: "Between two bookings", value: duration(room.bookingGapMin) }]
      : []),
    {
      id: "cancel",
      label: "Members can cancel",
      value: room.cancellationHours ? `Up to ${room.cancellationHours} h before` : "At any time",
    },
  ]

  return (
    <>
      {/* Wider screens have it at the top of the card. */}
      {imageUrl && (
        <div className="relative mb-2.5 aspect-video overflow-hidden rounded-lg @2xl:hidden">
          <Image src={imageUrl} alt={`Photo of ${room.name}`} fill unoptimized className="object-cover" sizes="100vw" />
        </div>
      )}
      {failed && (
        <p role="alert" className="border-t py-4 font-bold text-destructive">
          Some details could not be loaded. Reload to try again.
        </p>
      )}
      {canBook && active && (
        <CardRow title="Today">
          {day ? <Today room={room} day={day} /> : <p>Could not load today&apos;s bookings.</p>}
        </CardRow>
      )}
      {canBook && active && latest.today && (
        <CardRow title="Out of use">
          <RoomBlocks room={room} timeZone={latest.today.timezone} />
        </CardRow>
      )}
      {(resourceType?.canAssign || holders.length > 0) && (
        <CardRow title="Who has it">
          <div className="max-w-prose">
            {!holders.some(({ state }) => state === "current") && (
              <p className={cn("font-bold", holders.length > 0 && "pb-3")}>{holders.length === 0 || heldNow ? office : "Nobody now"}</p>
            )}
            {holders.length > 0 && <RoomHolders room={room} holders={holders} today={today} />}
          </div>
        </CardRow>
      )}
      {holds.length > 0 && (
        <CardRow title="Marked as taken">
          <RoomHolds room={room} holds={holds} today={today} />
        </CardRow>
      )}
      {canBook && (
        <CardRow title="Prices">
          {prices.length === 0 ? (
            <p>None set</p>
          ) : (
            <PriceList prices={prices} />
          )}
        </CardRow>
      )}
      {room.targetPlanIds.length > 0 && (
        <CardRow title="Plans">
          {plans.length === 0 ? <p>None is sold any more</p> : <PriceList prices={plans} />}
        </CardRow>
      )}
      {!canBook && room.targetPlanIds.length === 0 && (
        <CardRow title="Price">
          <p className="font-bold">{room.parentId ? "With its office" : "None set"}</p>
        </CardRow>
      )}
      {canBook && (
        <CardRow title="Booking rules">
          <Facts items={rules} />
        </CardRow>
      )}
      <CardRow title="Comes with">{amenities.length === 0 ? <p>Nothing listed</p> : <AmenityTags amenities={amenities} />}</CardRow>
      {(full?.parent || (!full && !failed && room.parentId)) && (
        <CardRow title="Part of">{full?.parent ? <Around room={full.parent} /> : <Skeleton className="h-11" />}</CardRow>
      )}
      {full?.children && full.children.length > 0 && (
        <CardRow title="Inside it">
          <Inside rooms={full.children} />
        </CardRow>
      )}
      <CardFoot id={room.id} noun="room">Added {formatDate(room.createdAt)}</CardFoot>
    </>
  )
}
