"use client"

import { useRef } from "react"
import Link from "next/link"
import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { PanelHead, PanelNote, PanelRow, panelLink } from "@/components/beside/panel"
import type { PanelPlace } from "@/components/beside/use-beside"
import { MetaLine, Section } from "@/components/details-parts"
import { Button } from "@/components/ui/button"
import { benefitLabel, sortBenefits } from "@/lib/benefits"
import { formatDate, formatPriceHt, formatSum, priceTtc } from "@/lib/format"
import type { PlanDto } from "@/lib/service/HsService"
import { paid } from "./plan-words"

/** What the front desk is asked about a plan, and for admins the way to change it. */
export function PlanPanel({
  plan,
  onEdit,
  checking,
  ...place
}: Readonly<PanelPlace & { plan: PlanDto; /** Undefined for staff, whom the API refuses. */ onEdit?: (plan: PlanDto) => void }>) {
  const heading = useRef<HTMLHeadingElement>(null)
  const { activeMemberships: members, benefits, cancellationDays, category, deposit, description, extras, hidden, priceHt, rateDiscounts, setupFee, vatRate } = plan
  const archived = plan.status === "archived"
  const once = (amount: number) => (amount > 0 ? `${formatSum(priceTtc(amount, vatRate))} with VAT` : "None")
  return (
    <>
      <PanelHead {...place} noun="plan" heading={heading} badge={archived ? "No longer sold" : "On sale"} title={plan.name} below={category?.name}>
        {hidden && <p>Hidden from the website and from staff who are not admins.</p>}
        {archived && <p>People who have it keep it. Nobody new can get it.</p>}
        <dl className="pt-4">
          <PanelRow label="Price">
            {formatSum(priceTtc(priceHt, vatRate))} with VAT
            <PanelNote>{formatPriceHt(priceHt)} before VAT</PanelNote>
          </PanelRow>
          <PanelRow label="Paid">{paid(plan)}</PanelRow>
          <PanelRow label="Deposit">{once(deposit)}</PanelRow>
          <PanelRow label="Setup fee">{once(setupFee)}</PanelRow>
          <PanelRow label="Notice to cancel">
            {cancellationDays > 0 ? `${cancellationDays} ${cancellationDays === 1 ? "day" : "days"}` : "None"}
          </PanelRow>
          <PanelRow label="People on it now">
            {members > 0 ? (
              <Link href={`/community/memberships?planId=${plan.id}`} prefetch={false} className={panelLink}>
                {members} {members === 1 ? "membership" : "memberships"}
              </Link>
            ) : (
              "Nobody"
            )}
          </PanelRow>
        </dl>
        {onEdit && !archived && (
          <div className="pt-3">
            <Button variant="sky" size="touch" disabled={checking} onClick={() => onEdit(plan)}>
              Edit
            </Button>
          </div>
        )}
      </PanelHead>
      <div className="space-y-5 px-5 py-5">
        {description && <p className="whitespace-pre-wrap">{description}</p>}
        <Lines title="What it includes" lines={sortBenefits(benefits).map(benefitLabel)} empty="Nothing listed." />
        <Lines
          title="Extras people can add"
          lines={extras.map((extra) => `${extra.name}, ${formatSum(priceTtc(extra.priceHt, extra.vatRate))} with VAT`)}
          empty="None."
        />
        <Lines
          title="Cheaper rooms"
          lines={rateDiscounts.map((discount) => `${discount.name}, ${formatDiscountValue(discount).replace(/ off$/, "")} off`)}
          empty="None."
        />
        <MetaLine id={plan.id} label="Plan">
          <span>Added {formatDate(plan.createdAt)}</span>
          {plan.code && <span>Code {plan.code}</span>}
        </MetaLine>
      </div>
    </>
  )
}

function Lines({ title, lines, empty }: Readonly<{ title: string; lines: string[]; empty: string }>) {
  return (
    <Section title={title}>
      {lines.length === 0 ? (
        <p className="text-muted-foreground">{empty}</p>
      ) : (
        <ul className="border-t">
          {lines.map((line, index) => (
            <li key={index} className="border-b py-2">{line}</li>
          ))}
        </ul>
      )}
    </Section>
  )
}
