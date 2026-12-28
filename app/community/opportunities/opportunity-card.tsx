"use client"

import { StatusTag } from "@/components/status-tag"
import { FoldCard } from "@/components/cards/fold-card"
import { FactLines, Zone } from "@/components/cards/parts"
import { apiString } from "@/lib/api-value"
import { formatDate, formatPriceHt, formatRelativeTime } from "@/lib/format"
import type { OpportunityDto } from "@/lib/service/HsService"
import { OpportunityDetails } from "./opportunity-details"
import {
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_STAGE_TONES,
  OPPORTUNITY_STAGE_LABELS,
  opportunityValue,
} from "./opportunity-meta"
import { RequestedAs, Wants } from "./opportunity-parts"
import { OpportunityRowActions } from "./opportunity-row-actions"

/** One opportunity of the list. A click opens how to reach them, what they want and what comes next. */
export function OpportunityCard({
  opportunity,
  onEdit,
  onConvert,
  open,
  onToggle,
  busy,
}: Readonly<{
  opportunity: OpportunityDto
  onEdit: (opportunity: OpportunityDto) => void
  onConvert: (opportunity: OpportunityDto) => void
  open: boolean
  onToggle: () => void
  busy: boolean
}>) {
  const { createdAt, id, interest, member, requestedPlan, stage } = opportunity
  const { total } = opportunityValue(opportunity)
  const source = apiString(opportunity.source)
  return (
    <FoldCard
      id={id}
      title={member?.fullName || "Unnamed customer"}
      open={open}
      onToggle={onToggle}
      tag={<StatusTag tone={OPPORTUNITY_STAGE_TONES[stage] ?? "off"}>{OPPORTUNITY_STAGE_LABELS[stage] ?? stage}</StatusTag>}
      meta={
        <>
          {/* Without a plan, what they want says this already. */}
          {requestedPlan && <span>{OPPORTUNITY_INTEREST_LABELS[interest] ?? interest}</span>}
          <RequestedAs opportunity={opportunity} />
        </>
      }
      facts={
        <div className="grid gap-x-5 gap-y-2 @md:grid-cols-2 @2xl:grid-cols-[minmax(0,1fr)_11rem_11rem] @4xl:grid-cols-[minmax(0,1fr)_16rem_16rem]">
          <Zone label="Wants" className="@md:col-span-2 @2xl:col-span-1">
            <Wants opportunity={opportunity} />
          </Zone>
          <Zone label="Worth">
            <FactLines value={total === null ? "No price yet" : `${formatPriceHt(total)} HT`} note={null} />
          </Zone>
          <Zone label="Came in">
            <FactLines value={formatRelativeTime(createdAt)} note={[formatDate(createdAt), source && `from ${source}`].filter(Boolean).join(" ")} />
          </Zone>
        </div>
      }
      menu={<OpportunityRowActions opportunity={opportunity} onEdit={onEdit} onConvert={onConvert} busy={busy} />}
    >
      <OpportunityDetails opportunity={opportunity} onEdit={onEdit} onConvert={onConvert} checking={busy} />
    </FoldCard>
  )
}
