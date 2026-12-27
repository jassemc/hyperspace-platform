"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { BOOKING_STATUS_LABELS } from "@/app/booking/bookings/booking-status"
import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { CardFoot, cardLink, CardRow, Facts, PriceList } from "@/components/cards/parts"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { apiString } from "@/lib/api-value"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { formatDate } from "@/lib/format"
import { getPlan } from "@/lib/service"
import type { OpportunityDto, OpportunityStage, PlanDto } from "@/lib/service/HsService"
import {
  conversionBlocker,
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_STAGE_EDITABLE_VALUES,
  OPPORTUNITY_STAGE_LABELS,
  opportunityValue,
  valueTiles,
} from "./opportunity-meta"
import { differentContact } from "./request-contact"
import { formatRequestedDates } from "./requested-dates"
import { useOpportunityStage } from "./use-opportunity-stage"

/** What the asked plan brings. Read when the card opens; the rest is on the row. */
function PlanBenefits({ planId }: Readonly<{ planId: string }>) {
  const [plan, setPlan] = useState<PlanDto | null | undefined>()
  useEffect(() => {
    let stale = false
    getPlan(planId).then(
      (loaded) => !stale && setPlan(loaded as PlanDto),
      () => !stale && setPlan(null),
    )
    return () => {
      stale = true
    }
  }, [planId])

  const benefits = sortBenefits(plan?.benefits ?? [])
  if (plan && benefits.length === 0) return null
  return (
    <CardRow title="The plan includes">
      {plan === undefined ? (
        <Skeleton className="h-6 max-w-sm" />
      ) : plan === null ? (
        <p>Could not load the plan.</p>
      ) : (
        <ul className="grid gap-x-5 gap-y-1.5 @2xl:grid-cols-2">
          {benefits.map((benefit, index) => (
            <li key={index} className="wrap-anywhere">{benefitLabel(benefit)}</li>
          ))}
        </ul>
      )}
    </CardRow>
  )
}

const PhoneLink = ({ phone }: Readonly<{ phone: string }>) => (
  <a href={`tel:${phone.replace(/\s+/g, "")}`} className={cardLink}>
    {phone}
  </a>
)

/** The rows of an open opportunity: what to do next first, then who, what and how much. */
export function OpportunityDetails({
  opportunity,
  onEdit,
  onConvert,
  checking,
}: Readonly<{
  opportunity: OpportunityDto
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
  /** Being read again, so it may be out of date. */
  checking: boolean
}>) {
  const { booking, closedAt, id, interest, member, notes, requestedPlan, requestedResource, stage } = opportunity
  const { pending, moveTo } = useOpportunityStage({ id, name: member?.fullName || "Unnamed customer" })
  const busy = pending || checking

  const typed = differentContact(opportunity)
  const phone = apiString(member?.phone)
  const planId = apiString(opportunity.requestedPlanId)
  const dates = formatRequestedDates(apiString(opportunity.requestedDate), apiString(opportunity.requestedEndDate))
  const value = opportunityValue(opportunity)
  const prices = valueTiles(value)
  const codes = [
    { id: "code", label: "Their code", value: apiString(opportunity.requestedDiscountCode) },
    { id: "offer", label: "Website offer", value: apiString(opportunity.publicOfferCode) },
  ].filter((code) => code.value && code.value !== value.discountCode)
  const slot = booking && bookingWhen(booking, booking.timezone)

  // The button that was pressed goes away with the stage it belonged to.
  const markContacted = async () => {
    if (await moveTo("contacted")) document.querySelector<HTMLElement>(`[data-card="${id}"]`)?.focus()
  }

  return (
    <>
      <CardRow title="Next step">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Won comes from a membership, never from here. */}
          {stage === "won" ? (
            <p className="font-bold">None, it is won</p>
          ) : (
            <NativeSelect
              aria-label="Stage"
              className="h-11 w-40 font-bold md:text-base"
              value={stage}
              disabled={busy}
              onChange={(event) => moveTo(event.target.value as OpportunityStage)}
            >
              {OPPORTUNITY_STAGE_EDITABLE_VALUES.map((option) => (
                <option key={option} value={option}>
                  {OPPORTUNITY_STAGE_LABELS[option]}
                </option>
              ))}
            </NativeSelect>
          )}
          {stage === "new" && (
            <Button variant="waiting" size="touch" disabled={busy} onClick={markContacted}>
              Mark contacted
            </Button>
          )}
          {!conversionBlocker(opportunity) && (
            <Button size="touch" disabled={busy} onClick={() => onConvert(opportunity)}>
              Turn into a membership
            </Button>
          )}
          {!planId && !closedAt && (
            <Button variant="outline" size="touch" disabled={busy} onClick={() => onEdit(opportunity)}>
              Add a plan
            </Button>
          )}
        </div>
        {!planId && !closedAt && (
          <p className="pt-2 text-sm text-muted-foreground">It needs a plan before it can become a membership.</p>
        )}
      </CardRow>
      <CardRow title="Contact">
        <Facts
          items={[
            { id: "phone", label: "Phone", value: phone ? <PhoneLink phone={phone} /> : "None given" },
            ...(typed.phone ? [{ id: "typed", label: "Phone with this request", value: <PhoneLink phone={typed.phone} /> }] : []),
            {
              id: "email",
              label: "Email",
              value: member?.email ? (
                <a href={`mailto:${member.email}`} className={cardLink}>
                  {member.email}
                </a>
              ) : (
                "None given"
              ),
            },
            ...(typed.company ? [{ id: "company", label: "Company", value: typed.company }] : []),
            ...(member
              ? [
                  {
                    id: "member",
                    label: "Member page",
                    value: (
                      <Link href={`/community/members/${member.id}`} prefetch={false} className={cardLink}>
                        {member.fullName}
                      </Link>
                    ),
                  },
                ]
              : []),
          ]}
        />
      </CardRow>
      <CardRow title="Wants">
        <Facts
          items={[
            { id: "plan", label: "Plan", value: requestedPlan?.name ?? "No plan yet" },
            ...(requestedPlan ? [] : [{ id: "interest", label: "Interested in", value: OPPORTUNITY_INTEREST_LABELS[interest] ?? interest }]),
            ...(requestedResource ? [{ id: "room", label: "Room", value: requestedResource.name }] : []),
            ...(dates ? [{ id: "dates", label: "When", value: dates }] : []),
          ]}
        />
      </CardRow>
      {booking && slot && (
        <CardRow title="Booking">
          <Link href={`/booking/bookings?booking=${booking.id}`} prefetch={false} className={cardLink}>
            {booking.resourceName}
          </Link>
          <p>
            {slot.day}, {slot.time}
          </p>
          <p className="text-muted-foreground">{BOOKING_STATUS_LABELS[booking.status]}</p>
        </CardRow>
      )}
      <CardRow title="Worth">
        {prices.length === 0 ? <p>No price yet</p> : <PriceList prices={prices} />}
        {codes.length > 0 && (
          <div className="pt-4">
            <Facts items={codes} />
          </div>
        )}
      </CardRow>
      {planId && <PlanBenefits key={planId} planId={planId} />}
      {notes && (
        <CardRow title="Notes">
          <p className="max-w-prose whitespace-pre-wrap wrap-anywhere">{notes}</p>
        </CardRow>
      )}
      {/* No time zone: an opportunity has no location, so these are dates. */}
      <CardFoot id={id} noun="opportunity">
        Came in {formatDate(opportunity.createdAt)}, updated {formatDate(opportunity.updatedAt)}
        {closedAt && `, closed ${formatDate(closedAt)}`}
      </CardFoot>
    </>
  )
}
