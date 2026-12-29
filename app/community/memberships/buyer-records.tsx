"use client"

import { useCallback, useState } from "react"
import { TickList } from "@/components/form/tick-list"
import { useList } from "@/components/form/use-list"
import { formatDate } from "@/lib/format"
import { getListMemberships, getListOpportunities } from "@/lib/service"
import type { MembershipDto, OpportunityDto } from "@/lib/service/HsService"
import { answeredLeadOptions, answeredLeads, openRequests, type Ticks } from "./answered-leads"
import { stillRuns } from "./membership-dates"

/** Asks which of the buyer's open opportunities the sale wins. Posts the ticked ones as `wonOpportunityIds`. Key it by member. */
export function AnsweredLeads({ memberId, planId }: Readonly<{ memberId: string; planId: string }>) {
  const [ticks, setTicks] = useState<Ticks>({})
  const load = useCallback(() => getListOpportunities({ limit: 100, offset: 0, sort: "DESC", memberId }), [memberId])
  const { items, failed } = useList<OpportunityDto>(load)

  if (failed) {
    return (
      <p className="text-sm text-muted-foreground">
        Their opportunities could not be checked, so none will be closed. You can still do that from Opportunities.
      </p>
    )
  }
  const leads = openRequests(items ?? [])
  if (leads.length === 0) return null
  return (
    <TickList
      label="Did they ask for this plan?"
      hint="A ticked opportunity is marked as won. Untick one they are still waiting for."
      name="wonOpportunityIds"
      options={answeredLeadOptions(leads)}
      empty=""
      value={answeredLeads(leads, planId, ticks)}
      onChange={(chosen) => setTicks(Object.fromEntries(leads.map(({ id }) => [id, chosen.includes(id)])))}
    />
  )
}

/** Says when the buyer already has the plan on the first day. They may want two, so it stops nothing. */
export function HasPlanAlready({
  memberId,
  companyId,
  planId,
  startsAt,
}: Readonly<{ memberId?: string; companyId?: string; planId: string; startsAt: string }>) {
  const load = useCallback(
    () => getListMemberships({ limit: 100, offset: 0, sort: "ASC", status: "active", memberId, companyId, planId }),
    [memberId, companyId, planId]
  )
  const own = stillRuns(useList<MembershipDto>(load).items ?? [], startsAt)
  if (!own) return null
  return (
    <p role="status" className="rounded-lg bg-soon-tint px-3.5 py-2.5 font-semibold text-soon">
      They already have {own.plan.name}, since {formatDate(own.startsAt)}. This adds a second one.
    </p>
  )
}
