"use client"

import { Choices, TextField } from "@/components/form/fields"
import { FormSection } from "@/components/form/form-section"
import { type Price, PriceFields } from "@/components/form/price-fields"
import type { PlanDto } from "@/lib/service/HsService"
import { type Cadence, cadences } from "./plan-form-model"

export interface PlanPrice extends Price {
  cadence: Cadence
  /** Months between payments, asked for "Something else" only. */
  otherMonths: string
  deposit: string
  setupFee: string
}

/** How often and how much, what is added at the start, and how to leave. */
export function PlanFormPrice({
  plan,
  value,
  onChange,
}: Readonly<{ plan?: PlanDto | null; value: PlanPrice; onChange: (value: PlanPrice) => void }>) {
  return (
    <>
      <div>
        <Choices
          label="How often it is paid"
          name="cadence"
          value={value.cadence}
          onChange={(cadence) => onChange({ ...value, cadence })}
          options={cadences(plan?.kind)}
          className="grid-cols-2 sm:grid-cols-3"
        />
        {plan?.kind === "recurring" && (
          <p className="mt-2 text-sm text-muted-foreground">It cannot become a one-time plan. Add a new plan for that.</p>
        )}
        {value.cadence === "other" && (
          <TextField
            name="otherMonths"
            label="Months between payments"
            type="number"
            inputMode="numeric"
            min="1"
            step="1"
            value={value.otherMonths}
            onChange={(event) => onChange({ ...value, otherMonths: event.target.value })}
            fieldClassName="mt-5 sm:max-w-xs"
            required
          />
        )}
      </div>

      <PriceFields value={value} onChange={(price) => onChange({ ...value, ...price })} />

      <FormSection title="Paid once, at the start" hint="Leave them at 0 when there is nothing extra to pay.">
        <div className="mt-3 grid gap-5 sm:grid-cols-2">
          <TextField
            name="deposit"
            label="Deposit, in TND HT"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.001"
            value={value.deposit}
            onChange={(event) => onChange({ ...value, deposit: event.target.value })}
          />
          <TextField
            name="setupFee"
            label="Setup fee, in TND HT"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.001"
            value={value.setupFee}
            onChange={(event) => onChange({ ...value, setupFee: event.target.value })}
          />
        </div>
      </FormSection>

      <FormSection title="When someone leaves">
        <TextField
          name="cancellationDays"
          label="Notice to cancel, in days"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          defaultValue={plan?.cancellationDays ?? 0}
          hint="0 lets them stop at any time."
          fieldClassName="mt-3 sm:max-w-xs"
        />
      </FormSection>
    </>
  )
}
