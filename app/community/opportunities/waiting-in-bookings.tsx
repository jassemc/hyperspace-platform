import Link from "next/link"

/** Where the website requests are that this list leaves out: staff answer those as a booking. */
export function WaitingInBookings({ count }: Readonly<{ count: number }>) {
  if (count === 0) return null
  return (
    <p className="px-4 pb-4">
      {count === 1 ? "1 website request is" : `${count} website requests are`} waiting for an answer in{" "}
      <Link href="/booking/bookings?status=pending" prefetch={false} className="font-bold underline underline-offset-3">
        Bookings
      </Link>
      .
    </p>
  )
}
