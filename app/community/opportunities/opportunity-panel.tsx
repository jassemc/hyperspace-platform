"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { BOOKING_STATUS_LABELS } from "@/app/booking/bookings/booking-status"
import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { PanelFoot, PanelHead, PanelNote, PanelRow, PanelText, panelLink, PhoneLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { apiString } from "@/lib/api-value"
import { benefitLabel } from "@/lib/benefits"
import { formatDate, formatPriceHt, formatRelativeTime } from "@/lib/format"
import { getPlan } from "@/lib/service"
import type { OpportunityDto, OpportunityStage, PlanDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import {
  conversionBlocker,
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_STAGE_EDITABLE_VALUES,
  OPPORTUNITY_STAGE_LABELS,
  opportunityValue,
  valueLines,
} from "./opportunity-meta"
import { differentContact } from "./request-contact"
import { formatRequestedDates } from "./requested-dates"
import { useOpportunityStage } from "./use-opportunity-stage"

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

  const benefits = plan?.benefits ?? []
  if (plan && benefits.length === 0) return null
  return (
    <PanelText label="The plan includes">
      {plan === undefined ? "Loading..." : plan === null ? "Could not load" : benefits.map(benefitLabel).join("\n")}
    </PanelText>
  )
}

export function OpportunityPanel({
  opportunity,
  onEdit,
  onConvert,
  checking,
  ...place
}: Readonly<
  PanelPlace & {
    opportunity: OpportunityDto
    onEdit: (opportunity: OpportunityDto) => void
    onConvert: (opportunity: OpportunityDto) => void
  }
>) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { member, stage, booking, requestedPlan, requestedResource, notes } = opportunity
  const name = member?.fullName || "Unnamed customer"
  const { pending, moveTo } = useOpportunityStage({ id: opportunity.id, name })
  const busy = pending || checking

  const typed = differentContact(opportunity)
  const phone = apiString(member?.phone)
  const planId = apiString(opportunity.requestedPlanId)
  const dates = formatRequestedDates(apiString(opportunity.requestedDate), apiString(opportunity.requestedEndDate))
  const source = apiString(opportunity.source)
  const value = opportunityValue(opportunity)
  const theirCode = apiString(opportunity.requestedDiscountCode)
  const offerCode = apiString(opportunity.publicOfferCode)
  const blocker = conversionBlocker(opportunity)
  const slot = booking && bookingWhen(booking, booking.timezone)

  // The button that was pressed goes away with the stage it belonged to.
  const markContacted = async () => {
    if (await moveTo("contacted")) heading.current?.focus()
  }

  return (
    <PanelHead
      {...place}
      noun="opportunity"
      heading={heading}
      // Won comes from a membership, never from here.
      badge={
        stage === "won" ? (
          OPPORTUNITY_STAGE_LABELS.won
        ) : (
          <div className="text-foreground">
            <NativeSelect
              aria-label="Stage"
              className={cn("h-11 w-40 font-bold md:text-base", stage === "new" ? "bg-waiting" : "bg-white")}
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
          </div>
        )
      }
      title={name}
      href={member ? `/community/members/${member.id}` : undefined}
      below={OPPORTUNITY_INTEREST_LABELS[opportunity.interest] ?? opportunity.interest}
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
          {requestedPlan ? requestedPlan.name : (requestedResource?.name ?? dates ?? "No plan yet")}
          {requestedPlan && requestedResource && <PanelNote>{requestedResource.name}</PanelNote>}
          {dates && (requestedPlan || requestedResource) && <PanelNote>{dates}</PanelNote>}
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
        <PanelRow label={value.total === null ? "Worth" : "Worth before VAT"}>
          {value.total === null ? "No price yet" : formatPriceHt(value.total)}
          {valueLines(value).map((line) => (
            <PanelNote key={line}>{line}</PanelNote>
          ))}
        </PanelRow>
        {theirCode && theirCode !== value.discountCode && <PanelRow label="Their code">{theirCode}</PanelRow>}
        {offerCode && offerCode !== value.discountCode && <PanelRow label="Website offer">{offerCode}</PanelRow>}
        <PanelRow label="Came in">
          {formatRelativeTime(opportunity.createdAt)}
          <PanelNote>
            {formatDate(opportunity.createdAt)}
            {source && ` from ${source}`}
            {typed.name && `, as ${typed.name}`}
          </PanelNote>
        </PanelRow>
        {opportunity.closedAt && <PanelRow label="Closed">{formatDate(opportunity.closedAt)}</PanelRow>}
        {planId && <PlanBenefits key={planId} planId={planId} />}
        {notes && <PanelText label="Notes">{notes}</PanelText>}
      </dl>
      <div className="flex flex-wrap gap-2.5 pt-3">
        {stage === "new" && (
          <Button variant="waiting" size="touch" disabled={busy} onClick={markContacted}>
            Mark contacted
          </Button>
        )}
        {!blocker && (
          <Button variant="sky" size="touch" disabled={busy} onClick={() => onConvert(opportunity)}>
            Turn into a membership
          </Button>
        )}
        <Button variant="sky" size="touch" disabled={busy} onClick={() => onEdit(opportunity)}>
          Edit
        </Button>
      </div>
      {!planId && !opportunity.closedAt && (
        <p className="pt-3 text-sm">Add a plan to turn this into a membership.</p>
      )}
      {/* No time zone: an opportunity has no location, so these are dates. */}
      <PanelFoot id={opportunity.id} noun="opportunity">
        Updated {formatDate(opportunity.updatedAt)}
      </PanelFoot>
    </PanelHead>
  )
}
