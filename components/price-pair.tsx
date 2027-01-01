import { cn } from "@/lib/utils"
import { formatHt, formatTtc } from "@/lib/format"

/** A price in a list: with VAT first, as on the website, and without VAT under it. */
export function PricePair({ ttc, ht, className }: Readonly<{ ttc: number; ht: number; className?: string }>) {
  return (
    <span className={cn("flex flex-col tabular-nums", className)}>
      <span className="font-bold">{formatTtc(ttc)}</span>
      <span className="text-sm font-normal text-muted-foreground">{formatHt(ht)}</span>
    </span>
  )
}
