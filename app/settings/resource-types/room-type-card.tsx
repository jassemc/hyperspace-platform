"use client"

import { StatusTag } from "@/components/status-tag"
import Link from "next/link"
import { Edit, MoreHorizontal } from "lucide-react"
import { typeHint } from "@/app/space/resources/room-form-sections"
import { HexagonTile } from "@/components/cards/hexagon-tile"
import { cardLink, FactLines, Zone } from "@/components/cards/parts"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { roomTypeUrl } from "@/lib/navigation-config"
import type { ResourceTypeDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { usedAs } from "./type-use"

/** How many rooms are of a type, and how they stand. */
export interface TypeRooms {
  total: number
  note: string | null
}

/** One room type, drawn like the rooms. For admins a click opens its form. */
export function RoomTypeCard({
  type,
  rooms,
  onEdit,
}: Readonly<{
  type: ResourceTypeDto
  /** Null when unknown, as staff are not shown hidden rooms. */
  rooms: TypeRooms | null
  onEdit?: () => void
}>) {
  const { id, icon, name, slug } = type
  return (
    <article
      className={cn(
        "relative grid grid-cols-[5rem_minmax(0,1fr)_auto] gap-3 rounded-xl border bg-background p-2.5 text-base @2xl:grid-cols-[9rem_minmax(0,1fr)_auto] @2xl:gap-x-5 @4xl:grid-cols-[14rem_minmax(0,1fr)_auto]",
        onEdit && "hover:border-primary",
      )}
    >
      <div className="relative min-h-20 overflow-hidden rounded-lg @2xl:row-span-2 @2xl:min-h-28">
        <HexagonTile id={id} name={name} icon={icon} />
      </div>
      <div className="flex min-w-0 flex-col items-start gap-1.5">
        <div className="flex max-w-full flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="min-w-0 text-xl leading-snug font-bold wrap-anywhere">
            {onEdit ? (
              <button
                type="button"
                onClick={onEdit}
                className="cursor-pointer rounded-sm text-left after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-foreground"
              >
                <span className="sr-only">Edit </span>
                {name}
              </button>
            ) : (
              name
            )}
          </h2>
          <StatusTag tone="plain">{usedAs(type)}</StatusTag>
        </div>
        <p className="hidden max-w-prose text-muted-foreground @2xl:block">{typeHint(type)}</p>
      </div>
      <div className="relative z-10 col-start-3 row-start-1">
        {onEdit && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11">
                <MoreHorizontal className="size-4" />
                <span className="sr-only">Open actions for {name}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={onEdit}>
                <Edit />
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="col-span-full grid gap-x-5 gap-y-2 border-t pt-3 @md:grid-cols-[minmax(0,1fr)_11rem] @2xl:col-span-2 @2xl:col-start-2 @4xl:grid-cols-[minmax(0,1fr)_16rem]">
        <Zone label="Rooms and desks">
          {rooms ? (
            <FactLines value={String(rooms.total)} note={rooms.note} />
          ) : (
            <Link href={roomTypeUrl(slug)} prefetch={false} className={cardLink}>
              See its rooms
            </Link>
          )}
        </Zone>
        <Zone label="Slug">
          <FactLines value={slug} note={null} />
        </Zone>
      </div>
    </article>
  )
}
