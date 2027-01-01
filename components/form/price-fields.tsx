"use client"

import type { ComponentProps } from "react"
import { formatHt, formatHtAsTtc } from "@/lib/format"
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

/** What a typed amount comes to with VAT; null while there is no number. */
export const typedTtc = (typed: string, vatRate: number): string | null =>
  typed.trim() === "" || !Number.isFinite(Number(typed)) ? null : formatHtAsTtc(Number(typed), vatRate)

type HtFieldProps = Omit<ComponentProps<typeof TextField>, "value" | "placeholder"> & {
  value: string
  /** Null where it cannot be told, so nothing is shown. */
  vatRate: number | null
  /** What counts while the field is empty. */
  usual?: number | null
}

/** An amount typed without VAT, with what it comes to with VAT under it. */
export function HtField({ value, vatRate, usual, hint, ...field }: Readonly<HtFieldProps>) {
  const typed = vatRate === null ? null : typedTtc(value, vatRate)
  const kept = vatRate !== null && value.trim() === "" && usual != null ? formatHtAsTtc(usual, vatRate) : null
  return (
    <TextField
      type="number"
      inputMode="decimal"
      min="0"
      step="0.001"
      {...field}
      value={value}
      placeholder={usual == null ? undefined : String(usual)}
      hint={
        typed || kept || hint ? (
          <>
            {(typed || kept) && <span className={typed ? "block text-base font-bold text-foreground tabular-nums" : "block tabular-nums"}>{typed ?? kept}</span>}
            {hint}
          </>
        ) : undefined
      }
    />
  )
}

export function PriceFields({ value, onChange }: Readonly<{ value: Price; onChange: (value: Price) => void }>) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <HtField
        name="priceHt"
        label="Price, in TND HT"
        vatRate={Number(value.vatRate) || 0}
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
  const total = formatHtAsTtc(Number(value.priceHt), Number(value.vatRate) || 0)
  return (
    <SummarySection>
      <SummaryPrice lines={[]} totalLabel="Price" total={total} ht={formatHt(Number(value.priceHt))} />
    </SummarySection>
  )
}
