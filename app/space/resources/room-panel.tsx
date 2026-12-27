"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { DayStrip, PanelHead, PanelNote, PanelRow, panelLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { AssignmentFormDialog } from "@/components/assignments/assignment-form-dialog"
import { RoomHolders } from "@/components/assignments/room-holders"
import { useNow } from "@/components/booking/calendar/use-now"
import { lastDay, longDate } from "@/components/record/account"
import { MetaLine, Section } from "@/components/details-parts"
import { useBookingForm } from "@/components/shell/booking-form"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { Board } from "@/app/today/board"
import { membershipPath } from "@/app/community/memberships/[id]/membership-route"
import { weekLines } from "@/app/settings/locations/week"
import { formatDate } from "@/lib/format"
import type { ResourceDto } from "@/lib/service/HsService"
import { ArchiveResourceAlert } from "./archive-resource-alert"
import { getRoomPanelAction, type RoomPanelData } from "./panel-data"
import { useResourceArchive } from "./resource-row-actions"
import { RESOURCE_STATUS_LABELS } from "./resource-status"
import { bookingLength, rateLine, roomNow } from "./room-facts"

/** Whether it is free now, with today's bookings under it. */
function Today({ room, day }: Readonly<{ room: ResourceDto; day: Board }>) {
  const now = useNow()
  const blocks = day.rooms.find(({ id }) => id === room.id)?.blocks
  if (!blocks) return <p className="pt-4">The day of this room is not available.</p>
  const status = now ? roomNow({ ...day, blocks }, now) : null
  return (
    <div className="pt-4">
      <DayStrip day={day} blocks={blocks} />
      {status && <p className="text-lg font-bold">{status}</p>}
      <p>
        {blocks.length === 0
          ? "No bookings today."
          : `${blocks.length} ${blocks.length === 1 ? "booking" : "bookings"} today.`}{" "}
        <Link href={`/booking/bookings?view=calendar&resourceId=${room.id}`} prefetch={false} className={panelLink}>
          See its calendar
        </Link>
      </p>
    </div>
  )
}

export function RoomPanel({
  room,
  canManage,
  onEdit,
  checking,
  ...place
}: Readonly<
  PanelPlace & {
    room: ResourceDto
    /** Only admins may change or archive a room. */
    canManage: boolean
    onEdit: (room: ResourceDto) => void
  }
>) {
  const heading = useRef<HTMLHeadingElement>(null)
  const [data, setData] = useState<RoomPanelData | "failed" | null>(null)
  const [asking, setAsking] = useState<"give" | "archive" | null>(null)
  const { pending, archive, restore } = useResourceArchive(room)
  const { openForm, loading, bookingForm } = useBookingForm({ resourceId: room.id, resourceName: room.name })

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

  const loaded = data === "failed" ? null : data
  const { active, amenities, capacity, description, hidden, imageUrl, rates, resourceType } = room
  const canBook = active && Boolean(resourceType?.canBook)
  const canGive = active && Boolean(resourceType?.canAssign)
  const holders = loaded?.holders
  const current = holders?.filter(({ state }) => state === "now") ?? []
  const length = bookingLength(room.minDurationMin, room.maxDurationMin)
  const busy = pending || checking
  // The API's status knows who has the room, not that it is closed today.
  const badge = !active
    ? "Archived"
    : loaded?.day?.closed
      ? "Closed today"
      : (RESOURCE_STATUS_LABELS[room.status] ?? "Unknown")
  const refocus = () => heading.current?.focus()

  return (
    <>
      <PanelHead
        {...place}
        noun="room"
        heading={heading}
        badge={badge}
        title={room.name}
        below={`${resourceType?.name ?? "Room"}, ${capacity} ${capacity === 1 ? "seat" : "seats"}`}
      >
        {hidden && <p>Hidden from the website and from staff who are not admins.</p>}
        {canBook &&
          (data === null ? (
            <Skeleton className="mt-4 h-20 bg-white/15" />
          ) : loaded?.day ? (
            <Today room={room} day={loaded.day} />
          ) : (
            <p className="pt-4">Could not load today&apos;s bookings.</p>
          ))}
        <dl className="pt-4">
          {(resourceType?.canAssign || current.length > 0) && (
            <PanelRow label="Who has it">
              {data === null
                ? "Loading..."
                : !holders
                  ? "Could not load"
                  : current.length === 0
                    ? "Nobody"
                    : current.map(({ assignment, customer }) => (
                        <span key={assignment.id} className="block">
                          <Link href={membershipPath(assignment.membershipId)} prefetch={false} className={panelLink}>
                            {customer ?? "Open the membership"}
                          </Link>
                          {assignment.endsAt && loaded && (
                            <PanelNote>until {longDate(lastDay(assignment.endsAt), loaded.today)}</PanelNote>
                          )}
                        </span>
                      ))}
            </PanelRow>
          )}
          {resourceType?.canBook && (
            <>
              <PanelRow label="Price">
                {rates.length === 0
                  ? "None set"
                  : rates.map((rate) => (
                      <span key={rate.id} className="block">
                        {rateLine(rate)}
                      </span>
                    ))}
              </PanelRow>
              {room.bookingTimes && (
                <PanelRow label="Its own hours">
                  {weekLines(room.bookingTimes).map(({ days, hours }) => (
                    <span key={days} className="block">
                      {hours}
                      <PanelNote>{days}</PanelNote>
                    </span>
                  ))}
                </PanelRow>
              )}
              {length && <PanelRow label="One booking">{length}</PanelRow>}
              <PanelRow label="Members can cancel">
                {room.cancellationHours ? `Up to ${room.cancellationHours} h before` : "At any time"}
              </PanelRow>
            </>
          )}
          <PanelRow label="Comes with">
            {amenities.length === 0 ? "Nothing listed" : amenities.map(({ name }) => name).join(", ")}
          </PanelRow>
          {room.targetPlanIds.length > 0 && (
            <PanelRow label="In plans">
              {data === null ? "Loading..." : loaded?.plans ? loaded.plans.join(", ") : "Could not load"}
            </PanelRow>
          )}
        </dl>
        <div className="flex flex-wrap gap-2.5 pt-3">
          {canBook && (
            <Button variant="sky" size="touch" disabled={busy || loading} onClick={openForm}>
              New booking
            </Button>
          )}
          {canGive && (
            <Button variant="sky" size="touch" disabled={busy} onClick={() => setAsking("give")}>
              Give to a membership
            </Button>
          )}
          {canManage && (
            <Button variant="sky" size="touch" disabled={busy} onClick={() => onEdit(room)}>
              Edit
            </Button>
          )}
          {canManage &&
            (active ? (
              <Button variant="sky" size="touch" disabled={busy} onClick={() => setAsking("archive")}>
                Archive
              </Button>
            ) : (
              <Button
                variant="sky"
                size="touch"
                disabled={busy}
                onClick={async () => {
                  if (await restore()) refocus()
                }}
              >
                Restore
              </Button>
            ))}
        </div>
      </PanelHead>
      <div className="space-y-5 px-5 py-5">
        {data === "failed" && <p className="text-destructive">Some details could not be loaded. Reload to try again.</p>}
        {imageUrl && (
          <div className="relative aspect-video overflow-hidden rounded-lg">
            <Image src={imageUrl} alt={`Photo of ${room.name}`} fill unoptimized className="object-cover" sizes="24rem" />
          </div>
        )}
        {description && <p>{description}</p>}
        {loaded && holders && holders.length > 0 && (
          <Section title="Given to">
            <RoomHolders room={room} holders={holders} today={loaded.today} />
          </Section>
        )}
        <MetaLine id={room.id} label="Room">
          <span>Added {formatDate(room.createdAt)}</span>
        </MetaLine>
      </div>

      {bookingForm}
      {asking === "give" && (
        <AssignmentFormDialog
          anchor={{ kind: "resource", resource: room }}
          open
          onOpenChange={(open) => !open && setAsking(null)}
        />
      )}
      <ArchiveResourceAlert
        open={asking === "archive"}
        onOpenChange={(open) => !open && setAsking(null)}
        resourceName={room.name}
        pending={pending}
        onConfirm={async () => {
          if (!(await archive())) return
          setAsking(null)
          refocus()
        }}
      />
    </>
  )
}
