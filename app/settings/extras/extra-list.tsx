"use client"

import { rowActions, SetupList, SetupName } from "@/components/setup/setup-list"
import { useEditing } from "@/components/setup/use-editing"
import { formatPriceHt, formatSum, priceTtc } from "@/lib/format"
import type { ExtraDto } from "@/lib/service/HsService"
import { AddExtraForm } from "./add-extra-form"

export function ExtraList({ extras, canManage }: Readonly<{ extras: ExtraDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<ExtraDto>()
  return (
    <>
      <SetupList
        title="Extras"
        about="Things people can add to a plan or a booking and pay for."
        canManage={canManage}
        addLabel="New extra"
        onAdd={add}
        rows={extras}
        emptyText="There are no extras yet."
        searchLabel="Find an extra"
        searchText={({ name, description, amenityName }) => [name, description, amenityName].join(" ")}
        columns={[
          {
            head: "Name",
            cell: (extra) => (
              <SetupName below={extra.description} onEdit={canManage ? () => edit(extra) : undefined}>
                {extra.name}
              </SetupName>
            ),
          },
          { head: "Before VAT", className: "text-right tabular-nums", cell: ({ priceHt }) => formatPriceHt(priceHt) },
          {
            head: "With VAT",
            className: "text-right tabular-nums",
            cell: ({ priceHt, vatRate }) => <span className="font-bold">{formatSum(priceTtc(priceHt, vatRate))}</span>,
          },
          {
            head: "Deposit",
            className: "text-right tabular-nums",
            cell: ({ deposit }) => (deposit > 0 ? formatPriceHt(deposit) : null),
          },
          ...rowActions<ExtraDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddExtraForm key={editing?.id ?? "new"} {...form} editingExtra={editing} />
    </>
  )
}
