"use client"

import Link from "next/link"
import { Edit, MoreHorizontal } from "lucide-react"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { FoldCard } from "@/components/cards/fold-card"
import { HiddenMark } from "@/components/cards/hidden-mark"
import { CardFoot, cardLink, CardRow, FactLines, Facts, PriceList, StatusTag, Zone } from "@/components/cards/parts"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { formatAmount, formatDate, formatPriceHt, formatTtc, priceTtc } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"
import { startCosts } from "./plan-facts"
import { paid } from "./plan-words"

/** The price in place of a picture: it is what plans are compared by. */
function PriceFigure({ plan }: Readonly<{ plan: PlanDto }>) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-secondary p-1 text-center">
      <p className="text-2xl leading-none font-extrabold tabular-nums @2xl:text-4xl">{formatAmount(plan.priceHt)}</p>
      <p className="pt-1 text-sm font-bold">TND HT</p>
      <p className="text-xs text-muted-foreground @2xl:text-sm">{paid(plan)}</p>
    </div>
  )
}

/** One plan of the list. A click opens all that the front desk is asked about it. */
export function PlanCard({
  plan,
  onEdit,
  open,
  onToggle,
  busy,
}: Readonly<{
  plan: PlanDto
  /** Undefined for staff, whom the API refuses. */
  onEdit?: (plan: PlanDto) => void
  open: boolean
  onToggle: () => void
  busy: boolean
}>) {
  const { activeMemberships: members, cancellationDays, code, description, extras, hidden, id, name, rateDiscounts, vatRate } = plan
  const archived = plan.status === "archived"
  const atStart = startCosts(plan)
  const includes = sortBenefits(plan.benefits).map(benefitLabel)
  return (
    <FoldCard
      id={id}
      title={name}
      open={open}
      onToggle={onToggle}
      tag={
        <StatusTag className={archived ? "bg-slate-200 text-slate-700" : "bg-free-tint text-free"}>
          {archived ? "No longer sold" : "On sale"}
        </StatusTag>
      }
      media={<PriceFigure plan={plan} />}
      meta={
        <>
          {formatTtc(priceTtc(plan.priceHt, vatRate))}
          {hidden && <HiddenMark />}
        </>
      }
      closed={description && <p className="line-clamp-1 max-w-prose wrap-anywhere">{description}</p>}
      opened={
        <>
          {description && <p className="whitespace-pre-wrap wrap-anywhere">{description}</p>}
          {hidden && <p className="text-muted-foreground">Hidden from the website and from staff who are not admins.</p>}
          {archived && <p className="text-muted-foreground">People who have it keep it. Nobody new can get it.</p>}
        </>
      }
      facts={
        <div className="grid gap-x-5 gap-y-2 @md:grid-cols-[minmax(0,1fr)_11rem] @4xl:grid-cols-[minmax(0,1fr)_16rem]">
          <Zone label="Includes">
            <p className="line-clamp-2 font-bold wrap-anywhere">{includes.join(", ") || "Nothing listed"}</p>
          </Zone>
          <Zone label="On it now">
            <FactLines value={members === 0 ? "Nobody" : `${members} ${members === 1 ? "membership" : "memberships"}`} note={null} />
          </Zone>
        </div>
      }
      menu={
        onEdit &&
        !archived && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11" disabled={busy}>
                <MoreHorizontal className="h-4 w-4" />
                <span className="sr-only">Open actions for {name}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => onEdit(plan)}>
                <Edit />
                Edit
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      }
    >
      {atStart.length > 0 && (
        <CardRow title="Paid at the start">
          <PriceList prices={atStart} />
        </CardRow>
      )}
      <CardRow title="Includes">
        {includes.length === 0 ? (
          <p>Nothing listed</p>
        ) : (
          <ul className="grid gap-x-5 gap-y-1.5 @2xl:grid-cols-2">
            {includes.map((line, index) => (
              <li key={index} className="wrap-anywhere">{line}</li>
            ))}
          </ul>
        )}
      </CardRow>
      {extras.length > 0 && (
        <CardRow title="Extras people can add">
          <PriceList
            prices={extras.map((extra) => ({
              id: extra.id,
              label: extra.name,
              price: `${formatPriceHt(extra.priceHt)} HT`,
              note: formatTtc(priceTtc(extra.priceHt, extra.vatRate)),
            }))}
          />
        </CardRow>
      )}
      {rateDiscounts.length > 0 && (
        <CardRow title="Cheaper rooms">
          <Facts
            items={rateDiscounts.map((discount) => ({
              id: discount.id,
              label: discount.name,
              value: `${formatDiscountValue(discount).replace(/ off$/, "")} off`,
            }))}
          />
        </CardRow>
      )}
      <CardRow title="Memberships">
        <Facts
          items={[
            {
              id: "members",
              label: "On it now",
              value:
                members > 0 ? (
                  <Link href={`/community/memberships?planId=${id}`} prefetch={false} className={cardLink}>
                    {members} {members === 1 ? "membership" : "memberships"}
                  </Link>
                ) : (
                  "Nobody"
                ),
            },
            {
              id: "notice",
              label: "Notice to cancel",
              value: cancellationDays > 0 ? `${cancellationDays} ${cancellationDays === 1 ? "day" : "days"}` : "None",
            },
          ]}
        />
      </CardRow>
      <CardFoot id={id} noun="plan">
        Added {formatDate(plan.createdAt)}
        {code && `, code ${code}`}
      </CardFoot>
    </FoldCard>
  )
}
