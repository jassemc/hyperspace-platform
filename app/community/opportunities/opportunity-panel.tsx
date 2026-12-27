"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { BOOKING_STATUS_LABELS } from "@/app/booking/bookings/booking-status"
import { bookingWhen } from "@/app/booking/bookings/booking-when"
import { PanelHead, PanelNote, PanelRow, panelLink, PhoneLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { BenefitList, ExtrasTable, MetaLine, Notes, Party, Section } from "@/components/details-parts"
import { Button } from "@/components/ui/button"
import { NativeSelect } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { apiString } from "@/lib/api-value"
import { formatDate, formatPriceHt, formatRelativeTime } from "@/lib/format"
import { getPlan } from "@/lib/service"
import type { OpportunityDto, OpportunityStage, PlanDto } from "@/lib/service/HsService"
import {
  conversionBlocker,
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_STAGE_EDITABLE_VALUES,
  OPPORTUNITY_STAGE_LABELS,
  opportunityValue,
  valueBreakdown,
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

  if (plan === undefined) return <Skeleton className="h-10 w-full" />
  if (plan === null) return <p className="text-destructive">Could not load what the plan includes.</p>
  return <BenefitList benefits={plan.benefits ?? []} emptyText="Nothing beyond the plan itself." />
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
  const breakdown = valueBreakdown(value)
  const theirCode = apiString(opportunity.requestedDiscountCode)
  const offerCode = apiString(opportunity.publicOfferCode)
  const blocker = conversionBlocker(opportunity)
  const slot = booking && bookingWhen(booking, booking.timezone)

  // The button that was pressed goes away with the stage it belonged to.
  const markContacted = async () => {
    if (await moveTo("contacted")) heading.current?.focus()
  }

  return (
    <>
      <PanelHead
        {...place}
        noun="opportunity"
        heading={heading}
        badge={OPPORTUNITY_STAGE_LABELS[stage]}
        waiting={stage === "new"}
        title={name}
        below={
          <>
            {OPPORTUNITY_INTEREST_LABELS[opportunity.interest] ?? opportunity.interest}, came in{" "}
            {formatRelativeTime(opportunity.createdAt)}
            {typed.name && `, as ${typed.name}`}
          </>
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
          <PanelRow label="Worth">
            {value.total === null ? "No price yet" : formatPriceHt(value.total)}
            {breakdown && (value.extras.length > 0 || value.discountHt > 0) && <PanelNote>{breakdown}</PanelNote>}
          </PanelRow>
          {theirCode && <PanelRow label="Their code">{theirCode}</PanelRow>}
          {offerCode && offerCode !== value.discountCode && <PanelRow label="Website offer">{offerCode}</PanelRow>}
          {/* Won comes from a membership, never from here. */}
          {stage !== "won" && (
            <div className="flex items-center justify-between gap-4 border-t border-white/30 py-2.5">
              <dt>
                <label htmlFor="opportunity-stage">Stage</label>
              </dt>
              <dd className="w-40 text-foreground">
                <NativeSelect
                  id="opportunity-stage"
                  className="h-11 bg-white font-bold md:text-base"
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
              </dd>
            </div>
          )}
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
      </PanelHead>
      <div className="space-y-5 px-5 py-5">
        {notes && (
          <Section title="Notes">
            <Notes>{notes}</Notes>
          </Section>
        )}
        {member && (
          <Section title="Customer">
            <Party kind="member" id={member.id} name={member.fullName} />
          </Section>
        )}
        {value.extras.length > 0 && (
          <Section title="Extras">
            <ExtrasTable extras={value.extras.map((extra) => ({ ...extra, id: extra.extraId }))} />
          </Section>
        )}
        {planId && (
          <Section title="Included with this plan">
            <PlanBenefits key={planId} planId={planId} />
          </Section>
        )}
        {/* No time zone: an opportunity has no location, so these are dates. */}
        <MetaLine id={opportunity.id} label="Opportunity">
          <span>
            Came in {formatDate(opportunity.createdAt)}
            {source && ` from ${source}`}
          </span>
          <span>Updated {formatDate(opportunity.updatedAt)}</span>
          {opportunity.closedAt && <span>Closed {formatDate(opportunity.closedAt)}</span>}
        </MetaLine>
      </div>
    </>
  )
}
