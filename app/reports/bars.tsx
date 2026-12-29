"use client"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { formatSum } from "@/lib/format"
import { cn } from "@/lib/utils"

/** Hidden from screen readers, like every chart here: the table under it says the same. */
export function PairedBars({
  rows,
  legend,
}: Readonly<{
  rows: { label: string; first: number; second: number; unfinished?: boolean }[]
  legend: [string, string]
}>) {
  const top = Math.max(...rows.flatMap(({ first, second }) => [first, second]))
  if (top <= 0) return null
  return (
    <div aria-hidden="true" className="max-w-3xl pb-6">
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {legend.map((name, index) => (
          <li key={name} className="flex items-center gap-2">
            <span className={cn("size-3 rounded-sm", FILLS[index])} />
            {name}
          </li>
        ))}
      </ul>
      <p className="mt-3 border-b pb-0.5 text-xs text-muted-foreground tabular-nums">{formatSum(top)}</p>
      <div className="flex h-40 border-b border-input">
        {rows.map(({ label, first, second }) => (
          <Tooltip key={label}>
            <TooltipTrigger asChild>
              <div className="flex h-full min-w-0 flex-1 items-end justify-center gap-0.5 px-1 hover:bg-secondary">
                {[first, second].map((value, index) => (
                  <div
                    key={legend[index]}
                    className={cn("w-full max-w-6 rounded-t", FILLS[index], value > 0 && "min-h-0.5")}
                    style={{ height: `${(Math.max(value, 0) / top) * 100}%` }}
                  />
                ))}
              </div>
            </TooltipTrigger>
            <TooltipContent className="text-sm tabular-nums">
              <span className="block font-bold">{label}</span>
              <span className="block">{legend[0]}: {formatSum(first)}</span>
              <span className="block">{legend[1]}: {formatSum(second)}</span>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
      <div className="flex pt-1 text-xs text-muted-foreground">
        {rows.map(({ label, unfinished }) => (
          <span key={label} className={cn("min-w-0 flex-1 text-center", unfinished && "font-bold text-foreground")}>
            {label.slice(0, 3)}
            {unfinished && <span className="block font-normal">so far</span>}
          </span>
        ))}
      </div>
    </div>
  )
}

const FILLS = ["bg-chart-1", "bg-chart-3"]

/** One bar for each row, with its figure at the end. */
export function RowBars({ rows }: Readonly<{ rows: { id: string; label: string; value: number }[] }>) {
  const top = Math.max(...rows.map(({ value }) => value))
  if (!(top > 0)) return null
  return (
    <ul aria-hidden="true" className="grid max-w-3xl grid-cols-[fit-content(10rem)_1fr] gap-x-3 gap-y-2 pb-6 text-sm">
      {rows.map(({ id, label, value }) => (
        <li key={id} className="col-span-2 grid grid-cols-subgrid items-center">
          <span className="wrap-anywhere">{label}</span>
          {/* The figure takes its room first, so the longest bar cannot push it off a phone. */}
          <span className="flex items-center gap-2 pr-28">
            <span className="h-5 min-w-0.5 shrink-0 rounded-r bg-chart-1" style={{ width: `${(value / top) * 100}%` }} />
            <span className="shrink-0 tabular-nums">{formatSum(value)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
