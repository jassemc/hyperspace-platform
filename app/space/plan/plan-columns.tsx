import { HiddenMark } from "@/components/cards/hidden-mark"
import { RowOpener } from "@/components/row-link"
import type { SetupColumn } from "@/components/setup/setup-table"
import { StackedLabel } from "@/components/stacked-label"
import { StatusTag } from "@/components/status-tag"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { formatHt, formatTtc, priceTtc } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"
import { PlanMenu } from "./plan-menu"
import { membershipCount, paid, PLAN_STATUS } from "./plan-words"

export function planColumns({
  hrefFor,
  onOpen,
  onEdit,
  onStop,
  narrow,
}: Readonly<{
  /** Where the plan opens beside the list. */
  hrefFor: (id: string) => string
  onOpen: (id: string) => void
  onEdit?: (plan: PlanDto) => void
  onStop?: (plan: PlanDto) => void
  /** A plan is open beside the list, which says what it includes. */
  narrow: boolean
}>): SetupColumn<PlanDto>[] {
  return [
    {
      head: "Plan",
      stacked: "col-start-1 row-start-1 min-w-0",
      cell: ({ category, hidden, id, name }) => (
        <div className="flex flex-col items-start wrap-break-word">
          <span className="flex items-center gap-2">
            <RowOpener id={id} href={hrefFor(id)} onOpen={() => onOpen(id)}>
              {name}
            </RowOpener>
            {hidden && <HiddenMark />}
          </span>
          {category && <span className="text-muted-foreground">{category.name}</span>}
        </div>
      ),
    },
    {
      head: "Price",
      className: "tabular-nums whitespace-nowrap",
      stacked: "col-start-1 row-start-2",
      cell: (plan) => (
        <>
          <span className="block font-bold">{formatHt(plan.priceHt)}</span>
          <span className="block text-sm text-muted-foreground">
            {formatTtc(priceTtc(plan.priceHt, plan.vatRate))}, {paid(plan).toLowerCase()}
          </span>
        </>
      ),
    },
    ...(narrow
      ? []
      : [
          {
            head: "Includes",
            stacked: "col-span-2 row-start-3 min-w-0",
            cell: ({ benefits }: PlanDto) => (
              <span className="line-clamp-2 max-w-prose wrap-anywhere">
                {sortBenefits(benefits).map(benefitLabel).join(", ") || <span className="text-muted-foreground">Nothing listed</span>}
              </span>
            ),
          },
        ]),
    {
      head: "On it now",
      className: "whitespace-nowrap",
      stacked: "col-span-2 row-start-4",
      cell: ({ activeMemberships }) => (
        <>
          <StackedLabel>On it now:</StackedLabel>
          {activeMemberships > 0 ? membershipCount(activeMemberships) : <span className="text-muted-foreground">Nobody</span>}
        </>
      ),
    },
    {
      head: "Status",
      stacked: "col-start-2 row-start-2 justify-self-end",
      cell: ({ status }) => <StatusTag tone={PLAN_STATUS[status].tone}>{PLAN_STATUS[status].label}</StatusTag>,
    },
    ...(onEdit
      ? [
          {
            head: "Actions",
            actions: true,
            className: "text-right @2xl:w-px",
            stacked: "col-start-2 row-start-1 justify-self-end",
            cell: (plan: PlanDto) => <PlanMenu plan={plan} onEdit={onEdit} onStop={onStop} />,
          },
        ]
      : []),
  ]
}
