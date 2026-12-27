import { buildBoard } from "@/app/today/board"
import { rangeFor } from "@/components/booking/calendar/types"
import { assignmentState } from "@/components/assignments/assignment-state"
import { allPages } from "@/lib/all-pages"
import { loadOrNull } from "@/lib/auth/load-or-null"
import { businessToday } from "@/lib/format"
import { primaryTimeZone } from "@/lib/locations"
import { getBookingCalendar, getListAssignments, getListMemberships, getListPlans } from "@/lib/service"
import type { AssignmentDto, BookingCalendarDto, MembershipDto, PlanDto, ResourceDto } from "@/lib/service/HsService"
import { deskHolderFact, plansFact, type CardFacts, type PageFacts } from "./card-facts"

/** Today's bookings, the holders and the plans of the rooms of one page: a few requests, however many rooms. */
export async function loadCardFacts(rooms: ResourceDto[]): Promise<PageFacts> {
  const timeZone = await primaryTimeZone()
  const today = businessToday(timeZone)
  const booked = rooms.filter(({ active, resourceType }) => active && resourceType?.canBook)
  const given = rooms.filter(({ resourceType }) => resourceType?.canAssign)
  const givenIds = new Set(given.flatMap(({ id, parentId }) => (parentId ? [id, parentId] : [id])))

  const [calendar, holders, plans] = await Promise.all([
    booked.length > 0
      ? loadOrNull(
          "today's bookings of the rooms",
          getBookingCalendar({
            ...rangeFor({ view: "day", date: today }, timeZone),
            resourceIds: booked.map(({ id }) => id).join(","),
          }) as Promise<BookingCalendarDto>,
        )
      : null,
    given.length > 0 ? loadHolders(givenIds, today) : null,
    rooms.some(({ targetPlanIds }) => targetPlanIds.length > 0)
      ? loadOrNull("the plans of the rooms", allPages<PlanDto>((page) => getListPlans({ ...page, sort: "ASC" })))
      : null,
  ])

  const factsOf = (room: ResourceDto): CardFacts => {
    // One room at a time: each has its own hours, and may be closed on its own.
    const mine = calendar?.resources.filter(({ resource }) => resource.id === room.id)
    const board = calendar && mine?.length ? buildBoard({ ...calendar, resources: mine }, today) : null
    return {
      day: !booked.includes(room)
        ? undefined
        : board
          ? {
              startMs: board.startMs,
              endMs: board.endMs,
              closed: board.closed,
              timeZone: board.timeZone,
              blocks: board.rooms[0].blocks,
            }
          : "failed",
      holder: !given.includes(room)
        ? undefined
        : holders
          ? deskHolderFact(
              {
                own: holders.filter(({ resourceId }) => resourceId === room.id),
                around: holders.filter(({ resourceId }) => resourceId === room.parentId),
              },
              today,
            )
          : "failed",
      plans:
        room.targetPlanIds.length === 0
          ? undefined
          : plans
            ? plansFact(plans.filter(({ id, status }) => status === "active" && room.targetPlanIds.includes(id)))
            : "failed",
    }
  }
  return { renderedAt: Date.now(), rooms: Object.fromEntries(rooms.map((room) => [room.id, factsOf(room)])) }
}

async function loadHolders(roomIds: Set<string>, today: string) {
  const assignments = await loadOrNull(
    "who has the rooms",
    allPages<AssignmentDto>((page) => getListAssignments({ ...page, sort: "DESC" })),
  )
  if (!assignments) return null
  const current = assignments.filter((one) => roomIds.has(one.resourceId) && assignmentState(one, today) !== "over")
  if (current.length === 0) return []
  const memberships = await loadOrNull(
    "the memberships that have the rooms",
    allPages<MembershipDto>((page) => getListMemberships({ ...page, sort: "DESC" })),
  )
  const byId = new Map(memberships?.map((membership) => [membership.id, membership]))
  return current.map((one) => {
    const membership = byId.get(one.membershipId)
    return {
      ...one,
      customer: membership ? (membership.company?.name ?? membership.member?.fullName ?? membership.name) : null,
    }
  })
}
