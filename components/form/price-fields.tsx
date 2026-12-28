"use client"

import { formatTtc, priceTtc } from "@/lib/format"
import { TextField } from "./fields"
import { SummaryPrice, SummarySection } from "./summary"

/** As typed, so a half-written number is left alone. */
export interface Price {
  priceHt: string
  vatRate: string
}

export function startPrice(from: { priceHt: number; vatRate: number } | null | undefined, vatDefault: number): Price {
  return { priceHt: from ? String(from.priceHt) : "", vatRate: String(from?.vatRate ?? vatDefault) }
}

export function PriceFields({ value, onChange }: Readonly<{ value: Price; onChange: (value: Price) => void }>) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextField
        name="priceHt"
        label="Price, in TND HT"
        type="number"
        inputMode="decimal"
        min="0"
        step="0.001"
        required
        value={value.priceHt}
        onChange={(event) => onChange({ ...value, priceHt: event.target.value })}
      />
      <TextField
        name="vatRate"
        label="VAT, in %"
        type="number"
        inputMode="decimal"
        min="0"
        max="100"
        step="0.01"
        required
        value={value.vatRate}
        onChange={(event) => onChange({ ...value, vatRate: event.target.value })}
      />
    </div>
  )
}

/** What the customer pays in the end; nothing until there is a price. */
export function PriceWithVat({ value }: Readonly<{ value: Price }>) {
  if (value.priceHt.trim() === "" || !Number.isFinite(Number(value.priceHt))) return null
  const total = formatTtc(priceTtc(Number(value.priceHt), Number(value.vatRate) || 0))
  return (
    <SummarySection>
      <SummaryPrice lines={[]} totalLabel="Price" total={total} />
    </SummarySection>
  )
}
