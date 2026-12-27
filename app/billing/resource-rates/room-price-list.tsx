"use client"

import { rowActions, SetupList, SetupName, type SetupGroup } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import { formatPriceHt, formatSum, priceTtc } from "@/lib/format"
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
    { id: "", title: types ? "Without a room type" : "All prices" },
  ]
  return (
    <>
      <SetupList
        title="Room prices"
        about="What a booking costs. Choose on each room which of these prices it has."
        canManage={canManage}
        addLabel="New price"
        onAdd={add}
        rows={rates}
        groups={groups}
        groupOf={({ resourceTypeId }) => (resourceTypeId in typeNames ? resourceTypeId : "")}
        emptyText="There are no room prices yet."
        searchLabel="Find a price"
        searchText={({ name, code, description, resourceTypeId, intervalType }) =>
          [name, code, description, typeNames[resourceTypeId], RATE_INTERVAL_LABELS[intervalType]].join(" ")
        }
        columns={[
          {
            head: "Name",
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
            head: "Paid",
            cell: ({ intervalType, isWeekendRate }) => `${RATE_INTERVAL_LABELS[intervalType]}${isWeekendRate ? ", on weekends" : ""}`,
          },
          {
            head: "Extras",
            cell: ({ extras }) => extras.map(({ name }) => name).join(", ") || null,
          },
          { head: "Before VAT", className: "text-right tabular-nums", cell: ({ priceHt }) => formatPriceHt(priceHt) },
          {
            head: "With VAT",
            className: "text-right tabular-nums",
            cell: ({ priceHt, vatRate }) => <span className="font-bold">{formatSum(priceTtc(priceHt, vatRate))}</span>,
          },
          ...rowActions<ResourceRateDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddResourceRateForm key={editing?.id ?? "new"} {...form} editingRate={editing} resourceTypeNames={typeNames} />
    </>
  )
}
