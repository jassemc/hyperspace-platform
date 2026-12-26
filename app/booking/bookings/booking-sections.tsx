"use client"

import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Code,
  Empty,
  ExtrasTable,
  MetaLine,
  Notes,
  Party,
  Section,
  Term,
  Terms,
} from "@/components/details-dialog-parts"
import type { BookingDto, CreditTransactionDto } from "@/lib/service/HsService"
import { formatDateTime, formatEnumLabel, formatPriceHt } from "@/lib/format"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import type { BookingDetails } from "./actions"
import { bookingValue } from "./booking-value"
import { FREE_REASON_LABELS } from "./free-reason"

function CreditRows({
  credits,
  timeZone,
}: Readonly<{ credits: CreditTransactionDto[]; timeZone: string }>) {
  if (credits.length === 0) return <Empty>No credits were used.</Empty>
  const total = credits.reduce((sum, c) => sum + Math.abs(c.delta), 0)
  return (
    <Terms>
      {credits.map((c) => (
        <Term
          key={c.id}
          label={
            <span className="min-w-0">
              <span className="block capitalize text-foreground">{formatEnumLabel(c.creditType)}</span>
              <span className="block text-xs">
                {formatDateTime(c.occurredAt, timeZone)}
                {c.expiresAt && ` · expires ${formatDateTime(c.expiresAt, timeZone)}`}
                {c.reason && ` · ${c.reason}`}
              </span>
            </span>
          }
          value={`−${Math.abs(c.delta)}`}
        />
      ))}
      <Term total label="Total credits" value={`−${total}`} />
    </Terms>
  )
}

/** Who booked, what comes with it and what it costs: the same in the dialog and beside the list. */
export function BookingSections({
  booking,
  details,
  timeZone,
}: Readonly<{
  booking: BookingDto
  /** Null while loading. */
  details: BookingDetails | null
  timeZone: string
}>) {
  // Shared with the table's Price column, so the two cannot disagree.
  const value = bookingValue(booking)
  const { extras, creditCovered, extrasHt, totalHt } = value

  return (
    <>
      <Section title="Customer">
        {booking.member ? (
          <Party
            kind="member"
            id={booking.member.id}
            name={booking.member.fullName}
            email={booking.member.email}
          />
        ) : booking.company ? (
          <Party kind="company" id={booking.company.id} name={booking.company.name} />
        ) : (
          <Empty>No customer attached.</Empty>
        )}
      </Section>

      <Section title="Extras">
        <ExtrasTable extras={extras.map((e) => ({ ...e, id: e.extraId }))} />
      </Section>

      <Section
        title="Credits used"
        aside={
          creditCovered && (
            <Badge variant="outline" className="font-normal">
              Credit covered
            </Badge>
          )
        }
      >
        {details === null ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <CreditRows credits={details.credits} timeZone={timeZone} />
        )}
      </Section>

      <Section title="Pricing">
        <Terms>
          {booking.isFree ? (
            <Term
              label="Complimentary"
              value={
                booking.freeReason
                  ? `${FREE_REASON_LABELS[booking.freeReason]} — nothing charged`
                  : "Nothing charged"
              }
            />
          ) : (
            <>
              {booking.requestedDiscountCode && (
                <Term
                  label="Requested code"
                  value={
                    <span className="inline-flex items-center gap-2">
                      <Code>{booking.requestedDiscountCode}</Code>
                      <Badge variant="outline" className="font-normal text-muted-foreground">
                        {booking.status === "pending"
                          ? "awaiting confirmation"
                          : booking.discount
                            ? "applied"
                            : "not applied"}
                      </Badge>
                    </span>
                  }
                />
              )}
              <Term
                label="Room (HT)"
                value={creditCovered ? "Covered by credits" : formatPriceHt(value.roomListHt)}
              />
              {/* The API stores the room net of the discount plus the list
                  price it came from; the row shows the list above, the
                  amount taken off here, and the net below — so the total
                  never looks like the discount was skipped (issue #37). */}
              {value.discount && (
                <>
                  <Term
                    label={
                      <>
                        Discount {value.discount.code} ({formatDiscountValue(value.discount)})
                        {value.discountPending && (
                          <Badge variant="outline" className="font-normal text-muted-foreground">
                            applied at confirmation
                          </Badge>
                        )}
                      </>
                    }
                    value={creditCovered ? "—" : formatPriceHt(value.discountHt)}
                  />
                  {!creditCovered && (
                    <Term label="Room after discount (HT)" value={formatPriceHt(value.roomHt)} />
                  )}
                </>
              )}
              <Term label="Extras (HT)" value={formatPriceHt(extrasHt)} />
              <Term
                total
                label={value.discountPending ? "Total HT (estimated)" : "Total HT"}
                value={formatPriceHt(totalHt)}
              />
            </>
          )}
        </Terms>
      </Section>

      {booking.notes && (
        <Section title="Notes">
          <Notes>{booking.notes}</Notes>
        </Section>
      )}

      <MetaLine id={booking.id} label="Booking">
        <span>Requested {formatDateTime(booking.createdAt, timeZone)}</span>
        <span>Updated {formatDateTime(booking.updatedAt, timeZone)}</span>
      </MetaLine>
    </>
  )
}
