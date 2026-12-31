import { formatDiscountValue } from "@/app/billing/discounts/discount-meta"
import { CheckField } from "@/components/form/fields"
import { FormSection } from "@/components/form/form-section"
import type { HeldDiscount } from "./plan-change"

/** The discounts a membership has, each kept with its new plan or not. */
export function HeldDiscounts({
  rows,
  failed,
  onTick,
}: Readonly<{ rows: HeldDiscount[]; failed: boolean; onTick: (id: string, ticked: boolean) => void }>) {
  return (
    <FormSection
      title="Discounts it has"
      hint={rows.some(({ locked }) => !locked) ? "Untick one to end it with this change." : null}
      failed={failed}
      message={failed ? "Those on the current bill only could not be loaded, so they stay." : null}
    >
      <ul className="mt-2">
        {rows.map(({ discount, detail, ticked, locked }) => (
          <li key={discount.id} className="border-b">
            <CheckField
              checked={ticked}
              disabled={locked}
              onChange={(event) => onTick(discount.id, event.target.checked)}
              className="min-h-14 py-1.5"
            >
              <span className="block font-bold wrap-anywhere">
                {discount.code}, {formatDiscountValue(discount)}
              </span>
              <span className="block text-sm text-muted-foreground">{detail}</span>
            </CheckField>
          </li>
        ))}
      </ul>
    </FormSection>
  )
}
