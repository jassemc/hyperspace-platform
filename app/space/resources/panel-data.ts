"use server"

import { addDays, rangeFor } from "@/components/booking/calendar/types"
import { assignmentState, type AssignmentState } from "@/components/assignments/assignment-state"
import { buildBoard, type Board } from "@/app/today/board"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { wallClockToUtcMs } from "@/lib/slots"
import { getBookingCalendar, getListAssignments, getListPlans, getMembership, getResource } from "@/lib/service"
import type {
  AssignmentDto,
  BookingCalendarDto,
  MembershipDto,
  PlanDto,
  ResourceDto,
} from "@/lib/service/HsService"
import { planTiles } from "./card-facts"
import type { PriceTile } from "@/components/cards/parts"

/** Older ones only say who was there before, so a few are enough. */
const OVER_SHOWN = 3

export interface RoomHolder {
  assignment: AssignmentDto
  state: AssignmentState
  /** Null when the membership could not be loaded. */
  customer: string | null
  plan: string | null
}

export interface RoomPanelData {
  today: string
  /** Null when it could not be loaded, undefined for a room nobody can book. */
  day: Board | null | undefined
  /** The hours it is open today; the board only knows them in whole hours. */
  open: { startMs: number; endMs: number }[]
  /** Null when they could not be loaded, which must not read as nobody. */
  holders: RoomHolder[] | null
  /** The plans that come with this room. Null when they could not be loaded. */
  plans: PriceTile[] | null
}

export async function openRoomAction(id: string): Promise<ResourceDto | null> {
  return loadOrNull("the room", getResource(id) as Promise<ResourceDto>)
}

async function roomHolders(resourceId: string, today: string): Promise<RoomHolder[] | null> {
  const assignments = await loadOrNull(
    "who has the room",
    allPages<AssignmentDto>((page) => getListAssignments({ ...page, sort: "DESC", resourceId })),
  )
  if (!assignments) return null
  const known = assignments.map((assignment) => ({ assignment, state: assignmentState(assignment, today) }))
  const of = (state: AssignmentState) => known.filter((one) => one.state === state)
  return Promise.all(
    [...of("now"), ...of("later"), ...of("over").slice(0, OVER_SHOWN)].map(async (one) => {
      const membership = await loadOrNull(
        "the membership that has the room",
        getMembership(one.assignment.membershipId) as Promise<MembershipDto>,
      )
      return {
        ...one,
        customer: membership && (membership.company?.name ?? membership.member?.fullName ?? membership.name),
        plan: membership?.name ?? null,
      }
    }),
  )
}

function openToday({ resources, timezone }: BookingCalendarDto, today: string) {
  return resources
    .flatMap(({ days }) => days.filter(({ date }) => date === today))
    .flatMap(({ windows }) => windows)
    .map(({ open, close }) => {
      const startMs = wallClockToUtcMs(today, open, timezone)
      const endMs = wallClockToUtcMs(today, close, timezone)
      // Closing at midnight is the start of the next day.
      return { startMs, endMs: endMs > startMs ? endMs : wallClockToUtcMs(addDays(today, 1), "00:00", timezone) }
    })
}

/** What the panel shows beyond the row itself. Each part fails on its own. */
export async function getRoomPanelAction(
  room: Pick<ResourceDto, "id" | "active" | "targetPlanIds"> & { canBook: boolean },
): Promise<RoomPanelData> {
  const timeZone = await primaryTimeZone()
  const today = businessToday(timeZone)
  const [calendar, holders, plans] = await Promise.all([
    room.canBook && room.active
      ? loadOrNull(
          "the room's day",
          getBookingCalendar({
            ...rangeFor({ view: "day", date: today }, timeZone),
            resourceIds: room.id,
          }) as Promise<BookingCalendarDto>,
        )
      : undefined,
    roomHolders(room.id, today),
    room.targetPlanIds.length > 0
      ? loadOrNull("the plans of the room", allPages<PlanDto>((page) => getListPlans({ ...page, sort: "ASC" })))
      : [],
  ])
  return {
    today,
    day: calendar && buildBoard(calendar, today),
    open: calendar ? openToday(calendar, today) : [],
    holders,
    plans:
      plans && planTiles(plans.filter(({ id, status }) => status === "active" && room.targetPlanIds.includes(id))),
  }
}
