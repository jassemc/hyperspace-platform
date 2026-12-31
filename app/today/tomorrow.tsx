import Link from "next/link"
import { nextDay } from "@/lib/format"
import { tomorrowText } from "./expected"
import { loadDay, loadExpected } from "./today-data"

/** Nothing on a closed day without bookings, or when it could not be loaded: "Expected today" already says so. */
export async function Tomorrow() {
  const [{ date, timeZone }, expected] = await Promise.all([loadDay(), loadExpected()])
  const text = expected && tomorrowText(expected.tomorrow, timeZone)
  if (!text) return null

  return (
    <p className="px-4 pb-11 md:px-8">
      <Link
        href={`/booking/bookings?view=calendar&date=${nextDay(date)}`}
        prefetch={false}
        className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
      >
        {text}
      </Link>
    </p>
  )
}
