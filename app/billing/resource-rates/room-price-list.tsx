"use client"

import type { SetupGroup } from "@/components/setup/find"
import { SetupList } from "@/components/setup/setup-list"
import { rowMenu, SetupName } from "@/components/setup/setup-table"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { useEditing } from "@/components/setup/use-editing"
import { formatPriceHt, formatTtcAmount, priceTtc } from "@/lib/format"
import type { ResourceRateDto, ResourceTypeDto } from "@/lib/service/HsService"
import { AddResourceRateForm } from "./add-resource-rate-form"
import { RATE_INTERVAL_LABELS } from "./rate-meta"

export function RoomPriceList({
  rates,
  types,
  canManage,
}: Readonly<{
  rates: ResourceRateDto[] | null
  types: ResourceTypeDto[] | null
  canManage: boolean
}>) {
  const { add, edit, editing, form } = useEditing<ResourceRateDto>()
  const typeNames = Object.fromEntries((types ?? []).map(({ id, name }) => [id, name]))
  const groups: SetupGroup[] = [
    ...(types ?? []).map(({ id, name, canBook }) => ({
      id,
      title: name,
      empty: canBook ? "This type can be booked, but it has no price yet." : undefined,
    })),
    // The prices are still worth showing when the types could not be loaded.
    { id: "", title: types ? "Without a room type" : "Prices" },
  ]
  return (
    <>
      <SetupList
        title="Room prices"
        canManage={canManage}
        addLabel="New price"
        onAdd={add}
        rows={rates}
        onRowClick={(rate) => (canManage ? () => edit(rate) : undefined)}
        groups={groups}
        groupLabel="Type"
        groupOf={({ resourceTypeId }) => (resourceTypeId in typeNames ? resourceTypeId : "")}
        emptyText="There are no room prices yet."
        searchLabel="Find a price"
        searchText={({ name, code, description, resourceTypeId, intervalType }) =>
          [name, code, description, typeNames[resourceTypeId], RATE_INTERVAL_LABELS[intervalType]].join(" ")
        }
        columns={[
          {
            head: "Name",
            stacked: "col-start-1 row-start-1 min-w-0",
            cell: (rate) => (
              <SetupName
                below={[rate.description, rate.code && `Code ${rate.code}`].filter(Boolean).join(" ")}
                onEdit={canManage ? () => edit(rate) : undefined}
              >
                {rate.name}
              </SetupName>
            ),
          },
          {
            head: "For",
            stacked: "col-start-1 row-start-2 min-w-0",
            cell: ({ resourceTypeId }) => typeNames[resourceTypeId] ?? <NoValue />,
          },
          {
            head: "Paid",
            stacked: "col-start-2 row-start-2 justify-self-end",
            cell: ({ intervalType, isWeekendRate }) => `${RATE_INTERVAL_LABELS[intervalType]}${isWeekendRate ? ", on weekends" : ""}`,
          },
          {
            head: "Extras",
            stacked: "col-span-2 row-start-4",
            cell: ({ extras }) =>
              extras.length > 0 ? (
                <>
                  <StackedLabel>Extras:</StackedLabel>
                  {extras.map(({ name }) => name).join(", ")}
                </>
              ) : (
                <NoValue />
              ),
          },
          {
            head: "Price TTC",
            className: "text-right tabular-nums whitespace-nowrap",
            stacked: "col-start-1 row-start-3",
            cell: ({ priceHt, vatRate }) => (
              <>
                <StackedLabel>TTC</StackedLabel>
                <span className="font-bold">{formatTtcAmount(priceTtc(priceHt, vatRate))}</span>
              </>
            ),
          },
          {
            head: "Price HT",
            className: "text-right tabular-nums whitespace-nowrap text-muted-foreground",
            stacked: "col-start-2 row-start-3 justify-self-end",
            cell: ({ priceHt }) => (
              <>
                <StackedLabel>HT</StackedLabel>
                {formatPriceHt(priceHt)}
              </>
            ),
          },
          ...rowMenu<ResourceRateDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddResourceRateForm key={editing?.id ?? "new"} {...form} editingRate={editing} resourceTypeNames={typeNames} />
    </>
  )
}
