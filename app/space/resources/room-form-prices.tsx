"use client"

import { Check } from "lucide-react"
import { formatHt, formatHtAsTtc } from "@/lib/format"
import type { ResourceRateDto } from "@/lib/service/HsService"
import { cn } from "@/lib/utils"
import { FormSection, focusRing, listMessage } from "@/components/form/form-section"
import { pickRate, priceRows } from "./room-form-sections"

const COLUMNS = "grid grid-cols-2 gap-x-3 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]"

/** The prices of one length to choose from, or what is paid when there are none. */
function Cell({
  label,
  rates,
  picked,
  onPick,
  none,
}: Readonly<{ label: string; rates: ResourceRateDto[]; picked: string[]; onPick: (rate: ResourceRateDto) => void; none: string }>) {
  if (rates.length === 0) return <p className="px-2 py-3 text-sm text-muted-foreground">{none}</p>
  return (
    <div role="group" aria-label={label} className="min-w-0">
      {rates.map((rate) => {
        const on = picked.includes(rate.id)
        // One price needs no name beside its length. Two of them do.
        const named = rates.length > 1 || rate.intervalType === "once"
        return (
          <button
            key={rate.id}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(rate)}
            className={cn("flex min-h-11 w-full cursor-pointer items-start gap-2.5 rounded-md px-2 py-2.5 text-left transition-colors hover:bg-accent", focusRing)}
          >
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                on ? "border-primary bg-primary text-primary-foreground" : "border-input",
              )}
            >
              {on && <Check className="size-3.5" strokeWidth={3} />}
            </span>
            <span className="min-w-0">
              <span className={cn("block tabular-nums", on ? "font-extrabold" : "text-muted-foreground")}>{formatHtAsTtc(rate.priceHt, rate.vatRate)}</span>
              <span className="block text-sm text-muted-foreground tabular-nums">{formatHt(rate.priceHt)}</span>
              <span className={cn("block text-sm text-muted-foreground wrap-anywhere", !named && "sr-only")}>{rate.name}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

/** What a booking costs, by length. A weekend price stands beside the normal one it replaces. */
export function RoomFormPrices({
  typeId,
  typeName,
  listed,
  failed,
  saved,
  leftover,
  picked,
  onChange,
}: Readonly<{
  typeId: string
  typeName: string
  /** Null while they load. */
  listed: ResourceRateDto[] | null
  failed: boolean
  /** What the room had. It stays on offer when the list does not have it. */
  saved: ResourceRateDto[]
  /** The type has no prices, but the room does. */
  leftover: boolean
  picked: ResourceRateDto[]
  onChange: (picked: ResourceRateDto[]) => void
}>) {
  // Prices are picked under one type at a time, so those of another are not on offer.
  const own = saved.filter(({ resourceTypeId }) => resourceTypeId === typeId)
  const offered = leftover ? own : [...(listed ?? []), ...own.filter(({ id }) => !listed?.some((rate) => rate.id === id))]
  const rows = priceRows(offered)
  const weekends = rows.some(({ weekend }) => weekend.length > 0)
  const ids = picked.map(({ id }) => id)
  const pick = (rate: ResourceRateDto) => onChange(pickRate(picked, rate))

  return (
    <FormSection
      title="Prices"
      hint={
        leftover
          ? `${typeName} is not booked by time, so these prices are not used. They stay until you take them off.`
          : "What a booking costs. Pick one price for each length you offer."
      }
      failed={failed && !leftover}
      message={
        leftover
          ? null
          : listMessage({
              failed,
              loading: listed === null,
              empty: offered.length === 0 && "This room type has no prices yet. Add them under Billing.",
              keeps: own.length > 0,
            })
      }
    >
      {rows.length > 0 && (
        <div className="-mx-2 mt-4 sm:mx-0">
          {weekends && (
            <div aria-hidden="true" className={cn(COLUMNS, "pb-2 text-sm text-muted-foreground")}>
              <span className="hidden sm:block" />
              <span className="px-2">Normal price</span>
              <span className="px-2">On weekends</span>
            </div>
          )}
          {rows.map(({ id, label, normal, weekend }) => (
            <div key={id} className={cn(COLUMNS, "border-t py-1.5")}>
              <p className="col-span-2 px-2 pt-2 font-bold sm:col-span-1 sm:px-0 sm:py-2.5">{label}</p>
              <Cell label={label} rates={normal} picked={ids} onPick={pick} none="Weekends only" />
              {weekends && <Cell label={`${label}, on weekends`} rates={weekend} picked={ids} onPick={pick} none="Same price" />}
            </div>
          ))}
        </div>
      )}
    </FormSection>
  )
}
