import type { TickOption } from "@/components/form/tick-list"
import { OPPORTUNITY_INTEREST_LABELS } from "@/app/community/opportunities/opportunity-meta"
import { formatDate } from "@/lib/format"
import type { OpportunityDto } from "@/lib/service/HsService"

/** What staff changed by hand, by opportunity. */
export type Ticks = Record<string, boolean>

/** The opportunities a sale can answer. One made with a booking is answered by that booking. */
export const openRequests = (all: OpportunityDto[]) =>
  all.filter(({ stage, booking }) => stage !== "won" && stage !== "lost" && !booking)

/** The ones to win: those that asked for this plan or for none, unless staff say otherwise. */
export const answeredLeads = (leads: OpportunityDto[], planId: string, ticks: Ticks) =>
  leads.filter(({ id, requestedPlanId }) => ticks[id] ?? (!requestedPlanId || requestedPlanId === planId)).map(({ id }) => id)

export const answeredLeadOptions = (leads: OpportunityDto[]): TickOption[] =>
  leads.map(({ id, createdAt, interest, requestedPlan, requestedResource }) => ({
    value: id,
    label: requestedPlan?.name ?? OPPORTUNITY_INTEREST_LABELS[interest],
    detail: [requestedResource?.name, `came in ${formatDate(createdAt)}`].filter(Boolean).join(", "),
  }))
