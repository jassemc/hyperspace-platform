import { RATE_INTERVAL_LABELS } from "@/app/billing/resource-rates/rate-meta"
import type { RateIntervalType, ResourceDto, ResourceRateDto, ResourceTypeDto } from "@/lib/service/HsService"

/**
 * `leftover` is something the type does not use but the room already has. It
 * stays in sight, so it can be taken off.
 */
export type SectionState = "used" | "leftover" | "hidden"

export interface Sections {
  prices: SectionState
  plans: SectionState
  hours: SectionState
}

type SavedRoom = Pick<ResourceDto, "resourceTypeId" | "rates" | "targetPlanIds" | "bookingTimes">

interface Chosen {
  /** Undefined until it is chosen, or while the types are not there. */
  type: ResourceTypeDto | undefined
  typeId: string
  room?: SavedRoom | null
}

/** Which sections go with a type: what is booked by time has prices and hours, the rest can be sold through plans. */
export function sectionsOf({ type, typeId, room }: Chosen): Sections {
  const saved = type && room?.resourceTypeId === typeId ? room : null
  const state = (used: boolean | undefined, has: boolean): SectionState => (used ? "used" : has ? "leftover" : "hidden")
  return {
    prices: state(type?.canBook, Boolean(saved?.rates?.length)),
    plans: state(type && !type.canBook, Boolean(saved?.targetPlanIds.length)),
    hours: state(type?.canBook, Boolean(saved?.bookingTimes)),
  }
}

/** Why the form has the sections it has. */
export function typeHint(type: ResourceTypeDto): string {
  if (type.canBook) return "Booked by time, so it has prices and opening hours."
  return "Comes with a plan, so it has no prices or opening hours of its own."
}

/**
 * What to know before picking plans for a room inside another. A desk in an office that is
 * given to a membership goes with it; one in an open space is sold by its own plans.
 */
export function partOfNote(around: { name: string; type: Pick<ResourceTypeDto, "canAssign"> | undefined } | undefined): string | null {
  return around?.type?.canAssign
    ? `It is part of ${around.name} and is taken with it. Leave this empty unless it is sold on its own.`
    : null
}

/** What changing the type does to the bookings of a room, or null. */
export function typeChangeNote(from: ResourceTypeDto | undefined, to: ResourceTypeDto | undefined): string | null {
  return from?.canBook && to && !to.canBook ? "Bookings it already has stay, but the calendar no longer shows this room." : null
}

export interface Lost {
  prices: number
  plans: number
  hours: boolean
}

/** What a save sends for the sections that depend on the type, and what was filled in but is not kept. */
export function whatIsSent({
  type,
  typeId,
  room,
  rates,
  planIds,
  activePlanIds,
  ownHours,
}: Chosen & {
  /** Every price picked, those for a type chosen before included. */
  rates: ResourceRateDto[]
  planIds: string[]
  /** Null while the plans are not there. */
  activePlanIds: string[] | null
  /** Whether it has hours of its own. */
  ownHours: boolean
}) {
  const sections = sectionsOf({ type, typeId, room })
  const hidden = (state: SectionState) => type !== undefined && state === "hidden"
  // The API refuses a price of another type, and a plan that is archived.
  const rateIds = rates.filter(({ resourceTypeId }) => resourceTypeId === typeId).map(({ id }) => id)
  const kept = planIds.filter((id) => activePlanIds?.includes(id) ?? true)
  const lost: Lost = {
    prices: typeId ? rates.length - rateIds.length : 0,
    plans: hidden(sections.plans) ? planIds.length : 0,
    hours: hidden(sections.hours) && ownHours,
  }
  return {
    rateIds,
    planIds: hidden(sections.plans) ? [] : kept,
    /** Hours that are not asked stay as they are, so those of the old type have to be cleared. */
    clearHours: hidden(sections.hours) && Boolean(room?.bookingTimes),
    lost,
  }
}

const counted = (count: number, noun: string) => count > 0 && `${count} ${noun}${count === 1 ? "" : "s"}`

/** "Not kept when you save: 2 prices and its own hours. They do not go with Hot Desk.", or null. */
export function lostText({ prices, plans, hours }: Lost, typeName: string): string | null {
  const parts = [counted(prices, "price"), counted(plans, "plan"), hours && "its own hours"].filter((part) => part !== false)
  const last = parts.pop()
  if (!last) return null
  const list = parts.length > 0 ? `${parts.join(", ")} and ${last}` : last
  const one = parts.length === 0 && prices + plans === 1
  return `Not kept when you save: ${list}. ${one ? "It does" : "They do"} not go with ${typeName}.`
}

const SHORTEST_FIRST: RateIntervalType[] = ["hour", "half_day", "day", "week", "month", "once"]

export interface PriceRow {
  id: RateIntervalType
  label: string
  normal: ResourceRateDto[]
  /** What it costs on Saturday and Sunday instead. */
  weekend: ResourceRateDto[]
}

/** The prices on offer by length, the cheapest first. */
export function priceRows(rates: ResourceRateDto[]): PriceRow[] {
  const sorted = rates.toSorted((a, b) => a.priceHt - b.priceHt)
  return SHORTEST_FIRST.map((id) => {
    const same = sorted.filter(({ intervalType }) => intervalType === id)
    return {
      id,
      label: RATE_INTERVAL_LABELS[id],
      normal: same.filter(({ isWeekendRate }) => !isWeekendRate),
      weekend: same.filter(({ isWeekendRate }) => isWeekendRate),
    }
  }).filter(({ normal, weekend }) => normal.length + weekend.length > 0)
}

/** Picks a price, or takes it off. A room has one for each length, and one for its weekends. */
export function pickRate(picked: ResourceRateDto[], rate: ResourceRateDto): ResourceRateDto[] {
  if (picked.some(({ id }) => id === rate.id)) return picked.filter(({ id }) => id !== rate.id)
  const sameSlot = (other: ResourceRateDto) =>
    other.resourceTypeId === rate.resourceTypeId &&
    other.intervalType === rate.intervalType &&
    other.isWeekendRate === rate.isWeekendRate
  return [...picked.filter((other) => !sameSlot(other)), rate]
}

/**
 * The plans that go with a type, and the others. The API links no plan to a
 * type, so what the rooms of the type have already decides. All of them go with
 * it while that says nothing: for its first room, or when it could not be loaded.
 */
export function splitPlans<P extends { id: string }>(
  plans: P[],
  rooms: Pick<ResourceDto, "targetPlanIds">[] | null,
): { usual: P[]; other: P[] } {
  const used = new Set(rooms?.flatMap(({ targetPlanIds }) => targetPlanIds))
  const usual = plans.filter(({ id }) => used.has(id))
  return usual.length > 0 ? { usual, other: plans.filter(({ id }) => !used.has(id)) } : { usual: plans, other: [] }
}
