import Link from "next/link"
import { nextDay } from "@/lib/format"
import { tomorrowText } from "./expected"
import { loadDay, loadExpected } from "./today-data"

/** Nothing when it could not be loaded: "Expected today" already says so. */
export async function Tomorrow() {
  const [{ date, timeZone }, expected] = await Promise.all([loadDay(), loadExpected()])
  if (!expected) return null

  return (
    <p className="px-4 pb-11 md:px-8">
      <Link
        href={`/booking/bookings?view=calendar&date=${nextDay(date)}`}
        prefetch={false}
        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
      >
        {tomorrowText(expected.tomorrow, timeZone)}
      </Link>
    </p>
  )
}
