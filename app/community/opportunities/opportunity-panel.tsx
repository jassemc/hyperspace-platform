"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { BOOKING_STATUS_LABELS } from "@/app/booking/bookings/booking-status"
import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { PanelFoot, PanelHead, PanelNote, PanelRow, PanelText, panelLink, PhoneLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { StatusTag } from "@/components/status-tag"
import { apiString } from "@/lib/api-value"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { formatDate, formatHt, formatRelativeTime, formatTtc } from "@/lib/format"
import { roomUrl } from "@/lib/navigation-config"
import { getPlan } from "@/lib/service"
import type { OpportunityDto, PlanDto } from "@/lib/service/HsService"
import {
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_STAGE_LABELS,
  OPPORTUNITY_STAGE_TONES,
  opportunityValue,
  valueTiles,
} from "./opportunity-meta"
import { askedFor, keptUntil, WAITING_LIST } from "./opportunity-parts"
import { OpportunityRowActions } from "./opportunity-row-actions"
import { differentContact } from "./request-contact"
import { formatRequestedDates } from "./requested-dates"

/** What the asked plan brings. Read when the panel opens; the rest is on the row. */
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
    <PanelText label="The plan includes">
      {plan === undefined ? "Loading..." : plan === null ? "Could not load" : benefits.map(benefitLabel).join("\n")}
    </PanelText>
  )
}

/** The open opportunity at the side of the list: how to reach them, what they want and what it is worth. */
export function OpportunityPanel({
  opportunity,
  onEdit,
  onConvert,
  onLose,
  checking,
  ...place
}: Readonly<
  PanelPlace & {
    opportunity: OpportunityDto
    onEdit: (opportunity: OpportunityDto) => void
    onConvert: (opportunity: OpportunityDto) => void
    onLose: (opportunity: OpportunityDto, focusBack: () => void) => void
  }
>) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { booking, closedAt, createdAt, id, interest, member, notes, requestedPlan, requestedResource, stage } = opportunity

  const typed = differentContact(opportunity)
  const phone = apiString(member?.phone)
  const planId = apiString(opportunity.requestedPlanId)
  const dates = formatRequestedDates(apiString(opportunity.requestedDate), apiString(opportunity.requestedEndDate))
  const source = apiString(opportunity.source)
  const value = opportunityValue(opportunity)
  const theirCode = apiString(opportunity.requestedDiscountCode)
  const offerCode = apiString(opportunity.publicOfferCode)
  const room = requestedResource && (
    <Link href={roomUrl(requestedResource.id)} prefetch={false} className={panelLink}>
      {requestedResource.name}
    </Link>
  )
  const asked = askedFor(opportunity)
  const kept = keptUntil(opportunity)
  const slot = booking && bookingWhen(booking, booking.timezone)

  return (
    <PanelHead
      {...place}
      noun="opportunity"
      heading={heading}
      badge={<StatusTag tone={OPPORTUNITY_STAGE_TONES[stage] ?? "off"}>{OPPORTUNITY_STAGE_LABELS[stage] ?? stage}</StatusTag>}
      title={member?.fullName || "Unnamed customer"}
      href={member ? `/community/members/${member.id}` : undefined}
      below={OPPORTUNITY_INTEREST_LABELS[interest] ?? interest}
      actions={
        <OpportunityRowActions
          opportunity={opportunity}
          onEdit={onEdit}
          onConvert={onConvert}
          onLose={onLose}
          onPanel
          disabled={checking}
          onDone={() => heading.current?.focus()}
        />
      }
    >
      <dl className="pt-4">
        <PanelRow label="Phone">
          {phone ? <PhoneLink phone={phone} /> : "None given"}
          {typed.phone && (
            <PanelNote>
              With this request: <PhoneLink phone={typed.phone} />
            </PanelNote>
          )}
        </PanelRow>
        <PanelRow label="Email">
          {member?.email ? (
            <a href={`mailto:${member.email}`} className={panelLink}>
              {member.email}
            </a>
          ) : (
            "None given"
          )}
        </PanelRow>
        {typed.company && <PanelRow label="Company">{typed.company}</PanelRow>}
        <PanelRow label="Wants">
          {requestedPlan?.name ?? room ?? dates ?? "No plan yet"}
          {requestedPlan && room && <PanelNote>{room}</PanelNote>}
          {asked && <PanelNote>{asked}</PanelNote>}
          {dates && (requestedPlan || requestedResource) && <PanelNote>{dates}</PanelNote>}
          {kept && <PanelNote>{kept}</PanelNote>}
          {opportunity.onWaitingList && <PanelNote>{WAITING_LIST}</PanelNote>}
          {!planId && !closedAt && <PanelNote>Add a plan to turn this into a membership.</PanelNote>}
        </PanelRow>
        {booking && slot && (
          <PanelRow label="Booking">
            <Link href={`/booking/bookings?booking=${booking.id}`} prefetch={false} className={panelLink}>
              {booking.resourceName}
            </Link>
            <PanelNote>
              {slot.day}, {slot.time}
            </PanelNote>
            <PanelNote>{BOOKING_STATUS_LABELS[booking.status]}</PanelNote>
          </PanelRow>
        )}
        <PanelRow label="Worth">
          {value.totalTtc === null ? "No price yet" : formatTtc(value.totalTtc)}
          {value.total !== null && <PanelNote>{formatHt(value.total)}</PanelNote>}
          {valueTiles(value)
            .filter((part) => part.id !== "total")
            .map((part) => (
              <PanelNote key={part.id}>
                {part.label} {part.price}
              </PanelNote>
            ))}
        </PanelRow>
        {theirCode && theirCode !== value.discountCode && <PanelRow label="Their code">{theirCode}</PanelRow>}
        {offerCode && offerCode !== value.discountCode && <PanelRow label="Website offer">{offerCode}</PanelRow>}
        <PanelRow label="Came in">
          {formatRelativeTime(createdAt)}
          <PanelNote>
            {formatDate(createdAt)}
            {source && ` from ${source}`}
            {typed.name && `, as ${typed.name}`}
          </PanelNote>
        </PanelRow>
        {closedAt && <PanelRow label="Closed">{formatDate(closedAt)}</PanelRow>}
        {opportunity.lostReason && <PanelText label="Why lost">{opportunity.lostReason}</PanelText>}
        {planId && <PlanBenefits key={planId} planId={planId} />}
        {notes && <PanelText label="Notes">{notes}</PanelText>}
      </dl>
      {/* No time zone: an opportunity has no location, so these are dates. */}
      <PanelFoot id={id} noun="opportunity">
        Updated {formatDate(opportunity.updatedAt)}
      </PanelFoot>
    </PanelHead>
  )
}
