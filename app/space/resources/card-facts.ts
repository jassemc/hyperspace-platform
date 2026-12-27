import { assignmentState } from "@/components/assignments/assignment-state"
import { cycleWords, lastDay, longDate } from "@/components/record/account"
import type { Board } from "@/app/today/board"
import { formatPriceHt } from "@/lib/format"
import type { AssignmentDto, PlanDto, ResourceRateDto } from "@/lib/service/HsService"
import { priceTiles, roomNow, type PriceTile } from "./room-facts"

/** One thing worth knowing about a room, and a quieter line under it. */
export interface Fact {
  value: string
  note: string | null
}

export type RoomDay = Omit<Board, "hours" | "rooms"> & Pick<Board["rooms"][number], "blocks">

/** What a closed card says beyond the room itself. Undefined is what does not apply. */
export interface CardFacts {
  day?: RoomDay | "failed"
  /** Null when nobody has it, now or later: its status says so already. */
  holder?: Fact | "failed" | null
  /** Null when none of its plans is sold any more. */
  plans?: PlansFact | "failed" | null
}

export interface PlansFact {
  names: string
  price: Fact
}

export interface PageFacts {
  /** The server's clock, for the first frame. */
  renderedAt: number
  rooms: Record<string, CardFacts>
}

export function todayFact(day: Parameters<typeof roomNow>[0], now: number): Fact {
  const count = day.blocks.length
  const bookings = `${count === 0 ? "No" : count} ${count === 1 ? "booking" : "bookings"} today`
  if (day.closed) return { value: "Closed today", note: count > 0 ? bookings : null }
  const value = roomNow(day, now) ?? (now < day.startMs ? "Not open yet" : "Closed for the night")
  return { value, note: bookings }
}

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

type PricedPlan = Pick<PlanDto, "id" | "name" | "priceHt" | "cycleMonths">

/** What the plans of a room cost, the cheapest first. HT: before VAT. */
export function planTiles(plans: PricedPlan[]): PriceTile[] {
  return plans
    .toSorted((a, b) => a.priceHt - b.priceHt)
    .map(({ id, name, priceHt, cycleMonths }) => ({
      id,
      label: name,
      price: `${formatPriceHt(priceHt)} HT`,
      note: cycleMonths ? cycleWords(cycleMonths) : "One-off",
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
