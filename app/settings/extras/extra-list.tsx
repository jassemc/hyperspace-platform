"use client"

import { NamedIcon } from "@/components/named-icon"
import { SetupList } from "@/components/setup/setup-list"
import { rowMenu, SetupName } from "@/components/setup/setup-table"
import { NoValue, StackedLabel } from "@/components/stacked-label"
import { useEditing } from "@/components/setup/use-editing"
import { PricePair } from "@/components/price-pair"
import { formatPriceHt, formatTtcAmount, priceTtc } from "@/lib/format"
import type { ExtraDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { AddExtraForm } from "./add-extra-form"

export function ExtraList({ extras, canManage }: Readonly<{ extras: ExtraDto[] | null; canManage: boolean }>) {
  const { add, edit, editing, form } = useEditing<ExtraDto>()
  return (
    <>
      <SetupList
        title="Extras"
        canManage={canManage}
        addLabel="New extra"
        onAdd={add}
        rows={extras}
        onRowClick={(extra) => (canManage ? () => edit(extra) : undefined)}
        emptyText="There are no extras yet."
        searchLabel="Find an extra"
        searchText={({ name, description, amenityName }) => [name, description, amenityName].join(" ")}
        columns={[
          {
            head: "Name",
            stacked: "col-start-1 row-start-1 min-w-0",
            cell: (extra) => (
              <div className="flex items-center gap-3">
                {/* The place stays when it has no amenity, so the names line up. */}
                <span
                  title={extra.amenityName ?? undefined}
                  className={cn("grid size-11 shrink-0 place-items-center rounded-lg", extra.amenityId && "bg-secondary text-primary")}
                >
                  {extra.amenityId && <NamedIcon icon={extra.amenityIcon} className="size-5" />}
                </span>
                <SetupName below={extra.description} onEdit={canManage ? () => edit(extra) : undefined}>
                  {extra.name}
                </SetupName>
              </div>
            ),
          },
          {
            head: "Price TTC",
            className: "text-right tabular-nums whitespace-nowrap",
            stacked: "col-start-1 row-start-2",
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
            stacked: "col-start-2 row-start-2 justify-self-end",
            cell: ({ priceHt }) => (
              <>
                <StackedLabel>HT</StackedLabel>
                {formatPriceHt(priceHt)}
              </>
            ),
          },
          {
            head: "Deposit",
            className: "text-right tabular-nums whitespace-nowrap",
            stacked: "col-span-2 row-start-3",
            cell: ({ deposit, vatRate }) =>
              deposit > 0 ? (
                <>
                  <StackedLabel>Deposit</StackedLabel>
                  <PricePair ttc={priceTtc(deposit, vatRate)} ht={deposit} className="@max-2xl:inline-flex" />
                </>
              ) : (
                <NoValue />
              ),
          },
          ...rowMenu<ExtraDto>(canManage, [{ label: "Edit", onClick: edit }], ({ name }) => name),
        ]}
      />
      <AddExtraForm key={editing?.id ?? "new"} {...form} editingExtra={editing} />
    </>
  )
}
