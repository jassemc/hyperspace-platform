import { assignmentState } from "@/components/assignments/assignment-state"
import { isDesk } from "@/components/assignments/room-missing"
import { lastDay, longDate, periodWords } from "@/components/record/account"
import { buildBoard, type Board } from "@/app/today/board"
import { addDays } from "@/components/booking/calendar/types"
import { formatHt, formatHtAsTtc } from "@/lib/format"
import { wallClockToUtcMs } from "@/lib/slots"
import type { AssignmentDto, PlanDto, ResourceDto, ResourceHolderDto, ResourcePlanDto, ResourceRateDto, ResourceRelativeDto } from "@/lib/service/HsService"
import type { Fact, PriceTile } from "@/components/cards/parts"
import { priceTiles, roomNow } from "./room-facts"

export type RoomDay = Omit<Board, "rooms"> &
  Pick<Board["rooms"][number], "blocks" | "closures"> & {
    /** The hours it is open; the board only knows them in whole hours. */
    open: { startMs: number; endMs: number }[]
  }

export interface PlansFact {
  names: string
  price: Fact
}

/** The server's clock, for the first frame, and the day it is where the rooms are. */
export interface Clock {
  renderedAt: number
  today: string
}

/** The day of a room as the cards draw it. Undefined for one nobody can book. */
export function roomDay({ id, name, today }: Pick<ResourceDto, "id" | "name" | "today">): RoomDay | undefined {
  if (!today) return undefined
  const { blocks: closures, bookings, date, timezone, windows } = today
  const blocks = bookings.map(({ id: bookingId, ...booking }) => ({ ...booking, bookingId }))
  const { rooms, ...board } = buildBoard(
    { timezone, resources: [{ resource: { id, name }, days: [{ date, windows }], blocks, closures }] },
    date,
  )
  const open = windows.map(({ open: from, close }) => {
    const startMs = wallClockToUtcMs(date, from, timezone)
    const endMs = wallClockToUtcMs(date, close, timezone)
    // Closing at midnight is the start of the next day.
    return { startMs, endMs: endMs > startMs ? endMs : wallClockToUtcMs(addDays(date, 1), "00:00", timezone) }
  })
  return { ...board, blocks: rooms[0].blocks, closures: rooms[0].closures, open }
}

/** Who has the room or the office around it, with or without a membership. Null when nobody has, now or later: its status says so already. */
export function roomHolder({ id, assignments = [], holds = [] }: Pick<ResourceDto, "id" | "assignments" | "holds">, today: string): Fact | null {
  const held = [
    ...assignments.map(({ resourceId, startsAt, endsAt, membership }) => ({ resourceId, startsAt, endsAt, customer: customerOf(membership) })),
    ...holds.map(({ resourceId, startsAt, endsAt, reason }) => ({ resourceId, startsAt, endsAt, customer: `Taken: ${reason}` })),
  ]
  return deskHolderFact(
    { own: held.filter(({ resourceId }) => resourceId === id), around: held.filter(({ resourceId }) => resourceId !== id) },
    today,
  )
}

/** What to say of a room nobody has. People without a desk of their own sit at any of the desks. */
export function nobodyFact({
  active,
  status,
  plans,
  ...room
}: Pick<ResourceDto, "active" | "status" | "capacity" | "targetPlanIds"> & { plans: Pick<ResourcePlanDto, "ownDesk">[] }): Fact {
  const ownDesk = plans.length > 0 && plans.every((plan) => plan.ownDesk)
  const note = isDesk(room) && !ownDesk
    ? { available: "Shared with everybody", occupied: "All shared desks are taken" }
    : // A desk inside an office is under no plan: it goes with the office.
      { available: "Free to give", occupied: room.targetPlanIds.length > 0 ? "Sold, but not given yet" : null }
  return { value: "Nobody", note: active && (status === "available" || status === "occupied") ? note[status] : null }
}

/** The plans it comes with that are still sold. */
export const soldPlans = ({ plans }: Pick<ResourceDto, "plans">) => plans.filter(({ status }) => status === "active")

export function todayFact(day: Parameters<typeof roomNow>[0], now: number): Fact {
  const count = day.blocks.length
  const bookings = `${count === 0 ? "No" : count} ${count === 1 ? "booking" : "bookings"} today`
  if (day.closed) return { value: "Closed today", note: count > 0 ? bookings : null }
  const value = roomNow(day, now) ?? (now < day.startMs ? "Not open yet" : "Closed for the night")
  return { value, note: bookings }
}

export const customerOf = ({ company, member, name }: ResourceHolderDto): string => company?.name ?? member?.fullName ?? name

type Held = Pick<AssignmentDto, "startsAt" | "endsAt"> & { customer: string | null }

/** Who has the room, or who gets it next. */
export function holderFact(
  held: Held[],
  today: string,
): Fact | null {
  const name = ({ customer }: { customer: string | null }) => customer ?? "A membership"
  const now = held.filter((one) => assignmentState(one, today) === "now")
  const [next] = held
    .filter((one) => assignmentState(one, today) === "later")
    .toSorted((a, b) => a.startsAt.localeCompare(b.startsAt))
  if (now.length === 0) {
    return next ? { value: "Nobody now", note: `${name(next)} from ${longDate(next.startsAt, today)}` } : null
  }
  const [{ endsAt }] = now
  return {
    value: now.length === 1 ? name(now[0]) : `${name(now[0])} and ${now.length - 1} more`,
    note: endsAt ? `Until ${longDate(lastDay(endsAt), today)}` : "No end date",
  }
}

/** The same for a desk, which goes with the office around it. */
export function deskHolderFact({ own, around }: { own: Held[]; around: Held[] }, today: string): Fact | null {
  const fact = holderFact(own, today)
  if (fact) return fact
  const office = holderFact(around, today)
  if (!office) return null
  const now = around.some((one) => assignmentState(one, today) === "now")
  return { value: office.value, note: now ? `Has the whole office. ${office.note}` : `The whole office: ${office.note}` }
}

type PricedPlan = Pick<PlanDto, "id" | "name" | "priceHt" | "vatRate" | "cycleMonths" | "periodType" | "periodValue">

/** What the plans of a room cost, the cheapest first. */
export function planTiles(plans: PricedPlan[]): PriceTile[] {
  return plans
    .toSorted((a, b) => a.priceHt - b.priceHt)
    .map(({ id, name, priceHt, vatRate, ...period }) => ({
      id,
      label: name,
      price: formatHtAsTtc(priceHt, vatRate),
      ht: formatHt(priceHt),
      note: period.cycleMonths || period.periodValue ? periodWords(period) : "One-off",
    }))
}

/** The plans a room comes with, and what they cost from. */
export function plansFact(plans: PricedPlan[]): PlansFact | null {
  const [cheapest] = planTiles(plans)
  if (!cheapest) return null
  const { label, price, note } = cheapest
  return {
    names: plans.map(({ name }) => name).join(", "),
    price:
      plans.length > 1
        ? { value: `From ${price}`, note: label }
        : { value: price, note },
  }
}

/** The price of the shortest time; the open card has them all. */
export function priceFact(rates: ResourceRateDto[]): Fact | null {
  const [first] = priceTiles(rates)
  if (!first) return null
  const label = first.label.toLowerCase()
  const more = rates.length - 1
  return { value: first.price, note: more > 0 ? `${label}, ${more} more ${more === 1 ? "price" : "prices"}` : label }
}

export interface RoomsInside {
  typeId: string
  typeName: string
  rooms: (ResourceRelativeDto & { label: string })[]
}

/** "Office 1 — Desk 01" is "Desk 01" next to its neighbours, when all of them start the same. */
function shortNames(rooms: ResourceRelativeDto[]): string[] {
  const parts = rooms.map(({ name }) => /^(.+?\s[—–-]\s+)(.+)$/.exec(name))
  const start = parts[0]?.[1]
  const same = rooms.length > 1 && start !== undefined && parts.every((part) => part?.[1] === start)
  return rooms.map(({ name }) => (same ? name.slice(start.length) : name))
}

/** The rooms inside another one, by type. */
export function roomsInside(children: ResourceRelativeDto[]): RoomsInside[] {
  // Desk 2 goes before desk 10.
  const sorted = children.toSorted((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
  return [...Map.groupBy(sorted, ({ resourceTypeId }) => resourceTypeId)].map(([typeId, rooms]) => {
    const labels = shortNames(rooms)
    return {
      typeId,
      typeName: rooms[0].typeName,
      rooms: rooms.map((one, index) => ({ ...one, label: labels[index] })),
    }
  })
}
