import Image from "next/image"
import { AmenityIcon } from "@/components/amenity-icon"
import { formatTimeOfDay } from "@/lib/format"
import type { ResourceDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import type { RoomDay } from "./card-facts"
import { OUT_OF_USE, RESOURCE_STATUS_CLASSES, RESOURCE_STATUS_LABELS } from "./resource-status"

/** How the room stands, as a coloured tag. The word says it too. */
export function RoomStatus({ room: { active, status } }: Readonly<{ room: Pick<ResourceDto, "active" | "status"> }>) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-sm font-bold",
        (active && RESOURCE_STATUS_CLASSES[status]) || OUT_OF_USE,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {active ? (RESOURCE_STATUS_LABELS[status] ?? "Unknown") : "Archived"}
    </span>
  )
}

/** What the room comes with, as the booking page draws it. */
export function AmenityTags({ amenities }: Readonly<{ amenities: ResourceDto["amenities"] }>) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {amenities.map(({ id, name, icon }) => (
        <li key={id} className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-1 text-sm">
          <AmenityIcon icon={icon} className="size-4 shrink-0 text-primary" />
          {name}
        </li>
      ))}
    </ul>
  )
}

/**
 * Today's bookings as a bar from opening to closing: blue is booked, yellow
 * waits for an answer, the line is now. The words beside it say the same.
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

/** The photo of the room, or its first letter on the hexagons of the booking page. Fills its box. */
export function RoomPhoto({ room: { id, name, imageUrl } }: Readonly<{ room: Pick<ResourceDto, "id" | "name" | "imageUrl"> }>) {
  if (imageUrl) {
    // Served from a public bucket whose host is unknown at build time.
    return <Image src={imageUrl} alt="" fill unoptimized className="object-cover" sizes="14rem" />
  }
  return (
    <div aria-hidden="true" className="absolute inset-0 grid place-items-center bg-secondary">
      <svg className="absolute inset-0 size-full text-primary/10">
        <defs>
          <pattern id={`hexagons-${id}`} width="56" height="97" patternUnits="userSpaceOnUse" patternTransform="scale(0.8)">
            <path
              d="M28 0 L56 16 V48 L28 64 L0 48 V16 Z M28 64 L56 80 V112 L28 128 L0 112 V80 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#hexagons-${id})`} />
      </svg>
      <span className="relative text-5xl font-extrabold text-primary/30">{name.trim().charAt(0).toUpperCase()}</span>
    </div>
  )
}
