"use client"

import { useRef } from "react"
import Link from "next/link"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { PanelFoot, PanelHead, PanelNote, PanelRow, PanelText, panelLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { StatusTag } from "@/components/status-tag"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { formatDate, formatHt, formatTtc, priceTtc } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"
import { startCosts } from "./plan-facts"
import { PlanMenu } from "./plan-menu"
import { membershipCount, paid, PLAN_STATUS, planCode } from "./plan-words"

/** The open plan at the side of the list: all that the front desk is asked about it. */
export function PlanPanel({
  plan,
  onEdit,
  onStop,
  checking,
  ...place
}: Readonly<PanelPlace & { plan: PlanDto; onEdit?: (plan: PlanDto) => void; onStop?: (plan: PlanDto) => void }>) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { activeMemberships, cancellationDays, category, code, description, extras, hidden, id, name, priceHt, rateDiscounts, status, vatRate } = plan
  const includes = sortBenefits(plan.benefits).map(benefitLabel)
  return (
    <PanelHead
      {...place}
      noun="plan"
      heading={heading}
      badge={<StatusTag tone={PLAN_STATUS[status].tone}>{PLAN_STATUS[status].label}</StatusTag>}
      title={name}
      below={category?.name}
      actions={<PlanMenu plan={plan} onEdit={onEdit} onStop={onStop} onPanel busy={checking} />}
    >
      {description && <p className="pt-3 whitespace-pre-wrap wrap-anywhere">{description}</p>}
      {hidden && <p className="pt-3">Hidden from the website and from staff who are not admins.</p>}
      {status === "archived" && <p className="pt-3">People who have it keep it. Nobody new can get it.</p>}
      <dl className="pt-4">
        <PanelRow label="Price">
          {formatHt(priceHt)}
          <PanelNote>{formatTtc(priceTtc(priceHt, vatRate))}</PanelNote>
          <PanelNote>{paid(plan)}</PanelNote>
        </PanelRow>
        {startCosts(plan).map(({ id: key, label, price, note }) => (
          <PanelRow key={key} label={label}>
            {price}
            <PanelNote>{note}</PanelNote>
            <PanelNote>Paid once, at the start</PanelNote>
          </PanelRow>
        ))}
        <PanelText label="Includes">{includes.join("\n") || "Nothing listed"}</PanelText>
        {extras.length > 0 && (
          <div className="border-t border-white/30 pt-2.5">
            <dt>Extras people can add</dt>
            <dd>
              <ul>
                {extras.map((extra) => (
                  <li key={extra.id} className="flex items-start justify-between gap-4 py-1.5 font-bold">
                    <span className="min-w-0 wrap-anywhere">{extra.name}</span>
                    <span className="shrink-0 text-right tabular-nums">
                      {formatHt(extra.priceHt)}
                      <PanelNote>{formatTtc(priceTtc(extra.priceHt, extra.vatRate))}</PanelNote>
                    </span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        {rateDiscounts.length > 0 && (
          <PanelText label="Cheaper rooms">
            {rateDiscounts
              .map((discount) => `${discount.name}: ${formatDiscountValue(discount).replace(/ off$/, "")} off`)
              .join("\n")}
          </PanelText>
        )}
        <PanelRow label="On it now">
          {activeMemberships > 0 ? (
            <Link href={`/community/memberships?planId=${id}`} prefetch={false} className={panelLink}>
              {membershipCount(activeMemberships)}
            </Link>
          ) : (
            "Nobody"
          )}
        </PanelRow>
        <PanelRow label="Notice to cancel">
          {cancellationDays > 0 ? `${cancellationDays} ${cancellationDays === 1 ? "day" : "days"}` : "None"}
        </PanelRow>
        {code && <PanelRow label="Code">{planCode(code)}</PanelRow>}
      </dl>
      <PanelFoot id={id} noun="plan">
        Added {formatDate(plan.createdAt)}
      </PanelFoot>
    </PanelHead>
  )
}
