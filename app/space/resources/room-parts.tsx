import { StatusTag } from "@/components/status-tag"
import Image from "next/image"
import { NamedIcon } from "@/components/named-icon"
import { HexagonTile } from "@/components/cards/hexagon-tile"
import { formatTimeOfDay } from "@/lib/format"
import type { ResourceDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import type { RoomDay } from "./card-facts"
import { statusLook } from "./resource-status"

/** How the room stands, as a coloured tag. The word says it too. */
export function RoomStatus({ room }: Readonly<{ room: Pick<ResourceDto, "active" | "status"> }>) {
  const { tone, text } = statusLook(room)
  return <StatusTag tone={tone}>{text}</StatusTag>
}

/** What the room comes with, as the booking page draws it. */
export function AmenityTags({ amenities }: Readonly<{ amenities: ResourceDto["amenities"] }>) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {amenities.map(({ id, name, icon }) => (
        <li key={id} className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-1 text-sm">
          <NamedIcon icon={icon} className="size-4 shrink-0 text-primary" />
          {name}
        </li>
      ))}
    </ul>
  )
}

/**
 * Today's bookings as a bar from opening to closing: blue is booked, yellow
 * waits for an answer, dark is out of use, the line is now. The words beside it say the same.
 */
export function DayBar({
  day,
  now,
  caption,
}: Readonly<{ day: RoomDay; now: number; /** Between the two hours. */ caption?: string | null }>) {
  const at = (ms: number) => formatTimeOfDay(new Date(ms).toISOString(), day.timeZone)
  const passed = ((now - day.startMs) / (day.endMs - day.startMs)) * 100
  return (
    <div aria-hidden="true">
      <div className="relative h-3 rounded-sm bg-tint">
        {day.closures.map(({ id, startMs, endMs }) => (
          <span
            key={id}
            className="absolute inset-y-0 min-w-1 rounded-sm bg-blue-950"
            style={{ left: `${((startMs - day.startMs) / (day.endMs - day.startMs)) * 100}%`, width: `${((endMs - startMs) / (day.endMs - day.startMs)) * 100}%` }}
          />
        ))}
        {day.blocks.map(({ id, left, width, waiting }) => (
          <span
            key={id}
            className={cn("absolute inset-y-0 min-w-1 rounded-sm border-x border-background", waiting ? "bg-waiting" : "bg-primary")}
            style={{ left: `${left}%`, width: `${width}%` }}
          />
        ))}
        {passed >= 0 && passed <= 100 && (
          <span className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground" style={{ left: `${passed}%` }} />
        )}
      </div>
      <p className="flex justify-between gap-2 pt-1 text-sm text-muted-foreground tabular-nums">
        <span>{at(day.startMs)}</span>
        {caption && <span>{caption}</span>}
        <span>{at(day.endMs)}</span>
      </p>
    </div>
  )
}

/** The photo of the room, or the icon of its type on the hexagons of the booking page. Fills its box. */
export function RoomPhoto({
  room: { id, name, imageUrl, resourceType },
}: Readonly<{ room: Pick<ResourceDto, "id" | "name" | "imageUrl" | "resourceType"> }>) {
  if (imageUrl) {
    // Served from a public bucket whose host is unknown at build time.
    return <Image src={imageUrl} alt="" fill unoptimized className="object-cover" sizes="14rem" />
  }
  return <HexagonTile id={id} name={name} icon={resourceType?.icon} />
}
