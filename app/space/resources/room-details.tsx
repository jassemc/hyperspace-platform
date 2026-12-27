"use client"

import { useEffect, useState, type ReactNode } from "react"
import Image from "next/image"
import Link from "next/link"
import { Copy } from "lucide-react"
import { weekLines } from "@/app/settings/locations/week"
import type { Board, BoardBlock } from "@/app/today/board"
import { RoomHolders } from "@/components/assignments/room-holders"
import { useNow } from "@/components/booking/calendar/use-now"
import { Skeleton } from "@/components/ui/skeleton"
import { copyText } from "@/lib/copy-text"
import { formatDate, formatTimeOfDay } from "@/lib/format"
import type { ResourceDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { todayFact, type PageFacts } from "./card-facts"
import { getRoomPanelAction, type RoomPanelData } from "./panel-data"
import { bookingLength, freeTimes, priceTiles, type PriceTile } from "./room-facts"
import { AmenityTags } from "./room-parts"

const link = "font-bold text-primary underline-offset-3 hover:underline focus-visible:outline-2 focus-visible:outline-foreground"

/** One row: its title under the photo, what it says under the name. */
function Row({ title, children }: Readonly<{ title: string; children: ReactNode }>) {
  return (
    <section className="grid gap-x-5 gap-y-2 border-t py-4 @2xl:grid-cols-[9rem_minmax(0,1fr)] @4xl:grid-cols-[14rem_minmax(0,1fr)]">
      <h3 className="font-bold">{title}</h3>
      <div className="min-w-0">{children}</div>
    </section>
  )
}

/** Short answers beside each other, each under what it answers. */
function Facts({ items }: Readonly<{ items: { id: string; label: string; value: string }[] }>) {
  return (
    <dl className="grid grid-cols-2 gap-x-5 gap-y-4 @2xl:grid-cols-3 @4xl:grid-cols-4">
      {items.map(({ id, label, value }) => (
        <div key={id} className="min-w-0">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="font-bold tabular-nums wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** A price list as on a menu: what it is for, and a dotted line that leads to its price. */
function PriceList({ prices }: Readonly<{ prices: PriceTile[] }>) {
  return (
    <dl className="grid max-w-lg gap-3">
      {prices.map(({ id, label, price, note }) => (
        <div key={id} className="grid grid-cols-[auto_minmax(6rem,1fr)] items-baseline">
          <dt className="min-w-0 font-bold wrap-anywhere">{label}</dt>
          <dd className="flex items-baseline pl-2 text-lg font-extrabold whitespace-nowrap tabular-nums">
            <span aria-hidden="true" className="mr-2 min-w-4 flex-1 border-b-2 border-dotted border-input" />
            {price}
          </dd>
          {note && <dd className="col-span-full text-sm text-muted-foreground">{note}</dd>}
        </div>
      ))}
    </dl>
  )
}

/** The day drawn hour by hour, with who is in the room. The lists under it say the same. */
function Timeline({ board, blocks, now }: Readonly<{ board: Board; blocks: BoardBlock[]; now: number }>) {
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), board.timeZone)
  const place = (ms: number) => ((ms - board.startMs) / (board.endMs - board.startMs)) * 100
  const passed = place(now)
  return (
    <div aria-hidden="true">
      <div className="relative h-12 overflow-hidden rounded-md bg-tint">
        {board.hours.slice(1).map((hour) => (
          <span key={hour} className="absolute inset-y-0 w-px bg-background" style={{ left: `${place(hour)}%` }} />
        ))}
        {blocks.map(({ id, name, left, width, waiting }) => (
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
function Today({ room, board, open }: Readonly<{ room: ResourceDto; board: Board; open: RoomPanelData["open"] }>) {
  const now = useNow()
  const blocks = board.rooms.find(({ id }) => id === room.id)?.blocks
  if (!blocks) return <p>Today&apos;s bookings are not available.</p>
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), board.timeZone)
  const span = ({ startMs, endMs }: { startMs: number; endMs: number }) => `${at(startMs)} to ${at(endMs)}`
  const free = freeTimes(open, blocks, now, room.minDurationMin ?? 0)
  return (
    <>
      <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
        <p className="text-lg font-bold">{now > 0 && todayFact({ ...board, blocks }, now).value}</p>
        <Link href={`/booking/bookings?view=calendar&resourceId=${room.id}`} prefetch={false} className={link}>
          See its calendar
        </Link>
      </div>
      {(!board.closed || blocks.length > 0) && (
        <>
          <div className="pt-3 pb-4">
            <Timeline board={board} blocks={blocks} now={now} />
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

/** Everything about a room that its closed card leaves out. Loaded when the card opens. */
export function RoomDetails({ room, facts }: Readonly<{ room: ResourceDto; facts: Promise<PageFacts> }>) {
  const [data, setData] = useState<RoomPanelData | "failed" | null>(null)
  const [office, setOffice] = useState<string | null>(null)

  // The row is a new object after every refresh, which follows each change made here.
  useEffect(() => {
    let stale = false
    const { id, active, targetPlanIds, resourceType } = room
    getRoomPanelAction({ id, active, targetPlanIds, canBook: Boolean(resourceType?.canBook) }).then(
      (loaded) => !stale && setData(loaded),
      () => !stale && setData("failed"),
    )
    return () => {
      stale = true
    }
  }, [room])

  // A desk nobody has of its own may still go with its office, which the card found out.
  useEffect(() => {
    let stale = false
    facts.then(
      ({ rooms }) => {
        const holder = rooms[room.id]?.holder
        if (!stale) setOffice(holder && holder !== "failed" ? [holder.value, holder.note].filter(Boolean).join(". ") : null)
      },
      () => undefined,
    )
    return () => {
      stale = true
    }
  }, [facts, room.id])

  const loaded = data === "failed" ? null : data
  const { active, amenities, imageUrl, resourceType } = room
  const canBook = Boolean(resourceType?.canBook)
  const holders = loaded?.holders
  const length = bookingLength(room.minDurationMin, room.maxDurationMin)
  const prices = priceTiles(room.rates ?? [])
  const rules = [
    ...(room.bookingTimes ? weekLines(room.bookingTimes) : []).map(({ days, hours }) => ({ id: days, label: days, value: hours })),
    ...(length ? [{ id: "length", label: "One booking", value: length }] : []),
    {
      id: "cancel",
      label: "Members can cancel",
      value: room.cancellationHours ? `Up to ${room.cancellationHours} h before` : "At any time",
    },
  ]

  return (
    <div className="px-2.5">
      {/* Wider screens have it at the top of the card. */}
      {imageUrl && (
        <div className="relative mb-2.5 aspect-video overflow-hidden rounded-lg @2xl:hidden">
          <Image src={imageUrl} alt={`Photo of ${room.name}`} fill unoptimized className="object-cover" sizes="100vw" />
        </div>
      )}
      {data === "failed" && (
        <p role="alert" className="border-t py-4 font-bold text-destructive">
          Some details could not be loaded. Reload to try again.
        </p>
      )}
      {canBook && active && (
        <Row title="Today">
          {data === null ? (
            <Skeleton className="h-36" />
          ) : loaded?.day ? (
            <Today room={room} board={loaded.day} open={loaded.open} />
          ) : (
            <p>Could not load today&apos;s bookings.</p>
          )}
        </Row>
      )}
      {(resourceType?.canAssign || Boolean(holders?.length)) && (
        <Row title="Who has it">
          {data === null ? (
            <Skeleton className="h-16" />
          ) : !holders ? (
            <p>Could not load who has it.</p>
          ) : (
            <div className="max-w-prose">
              {!holders.some(({ state }) => state === "now") && (
                <p className={cn("font-bold", holders.length > 0 && "pb-3")}>{holders.length === 0 && office ? office : "Nobody now"}</p>
              )}
              {loaded && holders.length > 0 && <RoomHolders room={room} holders={holders} today={loaded.today} />}
            </div>
          )}
        </Row>
      )}
      {canBook && (
        <Row title="Prices">
          {prices.length === 0 ? (
            <p>None set</p>
          ) : (
            <PriceList prices={prices} />
          )}
        </Row>
      )}
      {room.targetPlanIds.length > 0 && (
        <Row title="Plans">
          {data === null ? (
            <Skeleton className="h-11" />
          ) : !loaded?.plans ? (
            <p>Could not load the plans.</p>
          ) : loaded.plans.length === 0 ? (
            <p>None is sold any more</p>
          ) : (
            <PriceList prices={loaded.plans} />
          )}
        </Row>
      )}
      {!canBook && room.targetPlanIds.length === 0 && (
        <Row title="Price">
          <p className="font-bold">{room.parentId ? "With its office" : "None set"}</p>
        </Row>
      )}
      {canBook && (
        <Row title="Booking rules">
          <Facts items={rules} />
        </Row>
      )}
      <Row title="Comes with">{amenities.length === 0 ? <p>Nothing listed</p> : <AmenityTags amenities={amenities} />}</Row>
      <p className="flex flex-wrap items-center justify-between gap-x-3 border-t py-2 text-sm text-muted-foreground">
        Added {formatDate(room.createdAt)}
        <button
          type="button"
          onClick={() => copyText(room.id, "The room ID")}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 underline underline-offset-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground"
        >
          <Copy aria-hidden="true" className="size-3.5" />
          Copy ID
        </button>
      </p>
    </div>
  )
}
