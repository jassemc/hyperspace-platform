"use client"

import { useState } from "react"
import { DataTable, type TableFilter } from "@/components/data-table"
import type {
  OpportunityDto,
  OpportunityInterest,
  OpportunityStage,
  OpportunityStatsDto,
} from "@/lib/service/HsService"
import { createColumns } from "./columns"
import { AddOpportunityForm } from "./add-opportunity-form"
import { ConvertLeadForm } from "./convert-lead-form"
import { OpportunityDetailsDialog } from "./opportunity-details-dialog"
import {
  OPPORTUNITY_INTEREST_LABELS,
  OPPORTUNITY_INTEREST_VALUES,
  OPPORTUNITY_STAGE_TABS,
  opportunityTotals,
} from "./opportunity-meta"

interface OpportunityTableProps {
  /** Null when they could not be loaded, which must not read as none. */
  data: OpportunityDto[] | null
  totalCount?: number
  activeStage?: OpportunityStage
  activeInterest?: OpportunityInterest
  activeSource?: string
  activeCreatedFrom?: string
  activeCreatedTo?: string
  stats?: OpportunityStatsDto | null
}

export function OpportunityTable({
  data,
  totalCount,
  activeStage,
  activeInterest,
  activeSource,
  activeCreatedFrom,
  activeCreatedTo,
  stats,
}: Readonly<OpportunityTableProps>) {
  const totals = opportunityTotals(stats)

  // Interest is a fixed vocabulary; source is whatever staff have typed, so
  // its options come from the data with their counts.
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
      options: (stats?.bySource ?? []).map((entry) => ({
        value: entry.source,
        label: entry.source,
        count: entry.count,
      })),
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
  const [detailsOpportunity, setDetailsOpportunity] = useState<OpportunityDto | null>(null)

  // The details close first, so the two dialogs are never stacked.
  const handOff = (open: (opportunity: OpportunityDto) => void) => {
    if (!detailsOpportunity) return
    setDetailsOpportunity(null)
    open(detailsOpportunity)
  }

  const columns = createColumns({
    onDetails: setDetailsOpportunity,
    onEdit: setEditingOpportunity,
    onConvert: setConvertingOpportunity,
  })

  return (
    <>
      {/* Remount on filter change so pagination is re-read from the URL. */}
      <DataTable
        key={`${activeStage ?? "all"}-${activeInterest ?? "any"}-${activeSource ?? "any"}-${activeCreatedFrom ?? ""}-${activeCreatedTo ?? ""}`}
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
        searchPlaceholder="Search by member..."
      />
      {detailsOpportunity && (
        <OpportunityDetailsDialog
          key={detailsOpportunity.id}
          opportunity={detailsOpportunity}
          open={true}
          onOpenChange={(next) => {
            if (!next) setDetailsOpportunity(null)
          }}
          onEdit={() => handOff(setEditingOpportunity)}
          onConvert={() => handOff(setConvertingOpportunity)}
        />
      )}
      {editingOpportunity && (
        <AddOpportunityForm
          key={editingOpportunity.id}
          isOpen
          onClose={() => setEditingOpportunity(null)}
          editingOpportunity={editingOpportunity}
        />
      )}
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
