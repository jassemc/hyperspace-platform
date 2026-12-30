import { Fragment } from "react"
import Link from "next/link"
import { memberPath } from "@/app/community/members/[id]/member-route"
import { PersonHexagon } from "@/components/hexagon"
import type { ExpectedPersonDto } from "@/lib/service/HsService"
import { reasonText } from "./expected"
import { CheckIn, ExpectedForms, MarkArrived, OpenBooking } from "./expected-actions"
import { Nothing, RecordSection } from "@/components/record/record-section"
import { LOAD_FAILED } from "./section"
import { loadDay, loadExpected } from "./today-data"

export async function ExpectedToday() {
  const [{ timeZone }, expected] = await Promise.all([loadDay(), loadExpected()])
  const people = expected?.people

  return (
    <RecordSection id="expected" title={people && people.length > 0 ? `Expected today · ${people.length}` : "Expected today"}>
      <ExpectedForms timeZone={timeZone} version={expected}>
        {!people && <p className="py-2 text-destructive">{LOAD_FAILED}</p>}
        {people?.length === 0 && <Nothing>Nobody else is expected today.</Nothing>}
        <ul>
          {people?.map((person) => (
            <Person key={person.key} person={person} timeZone={timeZone} />
          ))}
        </ul>
      </ExpectedForms>
    </RecordSection>
  )
}

function Person({ person, timeZone }: Readonly<{ person: ExpectedPersonDto; timeZone: string }>) {
  const { memberId, reasons, checkIn } = person
  const name = person.name || "Unknown person"
  // The API lists only bookings not yet arrived, the earliest first.
  const bookingId = reasons.find(({ kind }) => kind === "booking")?.bookingId

  return (
    <li className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b py-2">
      <div className="flex min-w-0 flex-[1_1_15rem] items-center gap-3.5 max-md:basis-full">
        <PersonHexagon name={name} />
        <div className="min-w-0">
          {memberId ? (
            <Link href={memberPath(memberId)} prefetch={false} className="font-bold hover:underline">
              {name}
            </Link>
          ) : (
            <span className="font-bold">{name}</span>
          )}
          <div className="text-muted-foreground">
            {reasons.map((reason, i) => (
              <Fragment key={reason.bookingId ?? reason.membershipId ?? reason.opportunityId}>
                {i > 0 && ". "}
                {reason.bookingId ? (
                  <OpenBooking id={reason.bookingId}>{reasonText(reason, timeZone)}</OpenBooking>
                ) : (
                  reasonText(reason, timeZone)
                )}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-auto flex gap-2 max-md:basis-full">
        {bookingId && <MarkArrived bookingId={bookingId} name={name} />}
        {checkIn && memberId && <CheckIn visitor={{ memberId, name, basis: checkIn }} />}
      </div>
    </li>
  )
}
