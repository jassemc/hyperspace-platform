import { DAY_LABELS } from "@/app/settings/locations/location-meta"
import { formatAmount } from "@/lib/format"
import type { OpenSpaceDto, RoomTypeFiguresDto } from "@/lib/service/HsService"
import { counted, shareText } from "./figures-text"

/** How full an hour was: 0 for nobody, 4 for every seat taken. */
export function shade(average: number, seats: number): 0 | 1 | 2 | 3 | 4 {
  if (seats <= 0 || average <= 0) return 0
  if (average >= seats) return 4
  if (average <= seats / 4) return 1
  return average <= seats / 2 ? 2 : 3
}

type HoursUsed = Pick<RoomTypeFiguresDto, "paidHours" | "creditHours" | "freeHours">

export const bookedHours = ({ paidHours, creditHours, freeHours }: HoursUsed): number =>
  paidHours + creditHours + freeHours

export const usedShare = (row: HoursUsed & Pick<RoomTypeFiguresDto, "bookableHours">): string =>
  shareText(bookedHours(row), row.bookableHours)

export const hours = (value: number): string => formatAmount(Math.round(value * 100) / 100)

export function allSeatsTaken({
  seats,
  daysAtAllSeats,
  openDaysCounted,
  busiestWeekday,
}: Pick<OpenSpaceDto, "seats" | "daysAtAllSeats" | "openDaysCounted" | "busiestWeekday">): string {
  if (openDaysCounted === 0) return "There is no open day to count yet."
  const reached =
    seats > 0
      ? `Reached ${seats === 1 ? "the 1 seat" : `all ${seats} seats`} on ${daysAtAllSeats} of the last ${counted(openDaysCounted, "open day")}.`
      : "There are no hot desks, so no hour can be full."
  return busiestWeekday ? `${reached} Busiest: ${DAY_LABELS[busiestWeekday]}.` : reached
}
