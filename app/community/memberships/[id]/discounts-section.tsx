"use client"

import { useState } from "react"
import { Fact, Facts, Nothing, RecordRows, RecordSection } from "@/components/record/record-section"
import { Button } from "@/components/ui/button"
import { PricePair } from "@/components/price-pair"
import type { MembershipDiscountDto, MembershipDto } from "@/lib/service/HsService"
import { AddDiscountDialog } from "../add-discount-dialog"
import { cycleMonthsOf, dayWords, discountRows, discountsCanChange, usualPrice } from "../membership-value"
import { RemoveDiscountAlert } from "../remove-discount-alert"
import { useMembershipMutations } from "../use-membership-mutations"

/** What a membership has off its plan and its rooms, and what its next bill comes to. */
export function DiscountsSection({ membership, today }: Readonly<{ membership: MembershipDto; today: string }>) {
  const [adding, setAdding] = useState(false)
  const [leaving, setLeaving] = useState<MembershipDiscountDto | null>(null)
  const { pending, removeDiscount } = useMembershipMutations(membership)
  const rows = discountRows(membership, today)
  const canChange = discountsCanChange(membership)
  const { nextBill } = membership
  const usual = usualPrice(membership)

  return (
    <RecordSection
      title="Discounts"
      aside={
        canChange && (
          <Button variant="outline" size="touch" onClick={() => setAdding(true)}>
            Add discount
          </Button>
        )
      }
    >
      {rows.length === 0 ? (
        <Nothing>No discounts.</Nothing>
      ) : (
        <RecordRows>
          {rows.map(({ discount, title, value, lasts, removable }) => (
            <li key={discount.id} className="flex min-h-14 items-center gap-3 border-b py-1.5">
              <div className="grid min-w-0 flex-1 gap-x-4 wrap-anywhere sm:grid-cols-[2fr_3fr_3fr]">
                <span className="font-bold">{title}</span>
                <span>{value}</span>
                <span className="text-muted-foreground">{lasts}</span>
                {discount.voucherCode && <span className="text-sm text-muted-foreground sm:col-span-3">from voucher {discount.voucherCode}</span>}
                {discount.note && <span className="text-sm text-muted-foreground sm:col-span-3">{discount.note}</span>}
              </div>
              {removable && (
                <Button variant="ghost" size="touch" aria-label={`Remove ${title}`} onClick={() => setLeaving(discount)}>
                  Remove
                </Button>
              )}
            </li>
          ))}
        </RecordRows>
      )}
      {canChange && cycleMonthsOf(membership) !== null && (
        <div className="border-t">
          <Facts>
            <Fact strong label={nextBill ? `Next bill, ${dayWords(nextBill.startsAt, today)}` : "Next bill"}>
              {nextBill ? <PricePair ttc={nextBill.totalTtc} ht={nextBill.totalHt} /> : "None will come"}
            </Fact>
            <Fact label={usual.label}>
              <PricePair ttc={usual.amountTtc} ht={usual.amountHt} />
            </Fact>
          </Facts>
        </div>
      )}

      {adding && <AddDiscountDialog membership={membership} today={today} onClose={() => setAdding(false)} />}
      {leaving && (
        <RemoveDiscountAlert
          discount={leaving}
          pending={pending === "discount"}
          onClose={() => setLeaving(null)}
          onConfirm={async () => {
            if (await removeDiscount(leaving)) setLeaving(null)
          }}
        />
      )}
    </RecordSection>
  )
}
