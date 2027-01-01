"use client"

import { useState } from "react"
import { useAddressRecord } from "@/components/beside/use-address-record"
import { useBeside } from "@/components/beside/use-beside"
import { DataTable, type TableFilter } from "@/components/data-table"
import type {
  OpportunityDto,
  OpportunityInterest,
  OpportunityStatsDto,
} from "@/lib/service/HsService"
import { openOpportunityAction } from "./actions"
import { AddOpportunityForm } from "./add-opportunity-form"
import { createColumns } from "./columns"
import { ConvertLeadForm } from "./convert-lead-form"
import { LoseOpportunityDialog } from "./lose-opportunity-dialog"
import { OpportunityPanel } from "./opportunity-panel"
import {
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_INTEREST_VALUES,
  OPPORTUNITY_STAGE_TABS,
  opportunityTotals,
} from "./opportunity-meta"

const loadOpportunity = (id: string, known: OpportunityDto | null) => openOpportunityAction(id, known?.memberId)

interface OpportunityTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: OpportunityDto[] | null
  totalCount?: number
  activeInterest?: OpportunityInterest
  activeSource?: string
  activeCreatedFrom?: string
  activeCreatedTo?: string
  stats?: OpportunityStatsDto | null
  /** Every source among the leads, whichever is chosen. */
  sources: string[]
}

export function OpportunityTable({
  data,
  totalCount,
  activeInterest,
  activeSource,
  activeCreatedFrom,
  activeCreatedTo,
  stats,
  sources,
}: Readonly<OpportunityTableProps>) {
  const totals = opportunityTotals(stats)

  // Interest is a fixed vocabulary; source is whatever staff have typed, so
  // its options come from the data.
  const filters: TableFilter[] = [
    {
      key: "interest",
      label: "Interest",
      value: activeInterest,
      options: OPPORTUNITY_INTEREST_VALUES.map((value) => ({
        value,
        label: OPPORTUNITY_INTEREST_LABELS[value],
      })),
    },
    {
      key: "source",
      label: "Source",
      value: activeSource,
      // No counts here: the API's are for every tab, not for the one shown.
      options: sources.map((source) => ({ value: source, label: source })),
    },
    {
      kind: "dateRange",
      label: "Created",
      fromKey: "createdFrom",
      toKey: "createdTo",
      fromValue: activeCreatedFrom,
      toValue: activeCreatedTo,
      presets: [
        { label: "Today", days: 0 },
        { label: "Last 7 days", days: 7 },
        { label: "Last 30 days", days: 30 },
      ],
    },
  ]
  const [editingOpportunity, setEditingOpportunity] = useState<OpportunityDto | null>(null)
  const [convertingOpportunity, setConvertingOpportunity] = useState<OpportunityDto | null>(null)
  const [losing, setLosing] = useState<{ opportunity: OpportunityDto; focusBack: () => void } | null>(null)
  const askWhyLost = (opportunity: OpportunityDto, focusBack: () => void) => setLosing({ opportunity, focusBack })
  const selected = useAddressRecord({ param: "opportunity", rows: data, load: loadOpportunity })
  const beside = useBeside({
    selected,
    noun: "opportunity",
    render: (opportunity, place) => (
      <OpportunityPanel
        key={opportunity.id}
        opportunity={opportunity}
        onEdit={setEditingOpportunity}
        onConvert={setConvertingOpportunity}
        onLose={askWhyLost}
        {...place}
      />
    ),
  })
  const openDetails = ({ id }: OpportunityDto) => beside.open(id)
  const columns = createColumns({
    hrefFor: selected.hrefFor,
    onOpen: openDetails,
    onEdit: setEditingOpportunity,
    onConvert: setConvertingOpportunity,
    onLose: askWhyLost,
  })

  return (
    <>
      <DataTable
        columns={columns}
        data={data}
        totalCount={totalCount}
        filters={filters}
        // No timeZone prop: an opportunity has no location, so there is no
        // zone to hand DataTable other than the reader's own — its default.
        // Do not "fix" this by threading a location in; this call site has
        // none to give, on purpose.
        showStatusTabs={true}
        statusTabOptions={OPPORTUNITY_STAGE_TABS.map((tab) => ({
          ...tab,
          count: totals.countFor(tab.value),
        }))}
        statusAllCount={totals.total}
        serverSearch
        searchElsewhere
        recordParam="opportunity"
        stacked
        framed
        aside={beside.aside}
        onRowClick={openDetails}
        selectedRow={(opportunity) => opportunity.id === selected.id}
      />
      {beside.sheet}
      {editingOpportunity && (
        <AddOpportunityForm
          key={editingOpportunity.id}
          isOpen
          onClose={() => setEditingOpportunity(null)}
          editingOpportunity={editingOpportunity}
        />
      )}
      {losing && <LoseOpportunityDialog key={losing.opportunity.id} {...losing} onClose={() => setLosing(null)} />}
      {convertingOpportunity && (
        <ConvertLeadForm
          key={convertingOpportunity.id}
          onClose={() => setConvertingOpportunity(null)}
          opportunity={convertingOpportunity}
        />
      )}
    </>
  )
}
