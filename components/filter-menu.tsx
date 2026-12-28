"use client"

import type { ReactNode } from "react"
import { SlidersHorizontal } from "lucide-react"
import { listButton } from "@/components/list-button"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

/** The filters of a list behind one icon, which says how many are chosen. */
export function FilterMenu({
  open,
  onOpenChange,
  chosen,
  onClear,
  children,
}: Readonly<{
  open: boolean
  onOpenChange: (open: boolean) => void
  chosen: number
  /** Left out while there is nothing to clear. */
  onClear?: () => void
  children: ReactNode
}>) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          title="Filters"
          aria-label={chosen > 0 ? `Filters, ${chosen} chosen` : "Filters"}
          className={cn(
            listButton,
            "relative w-11 px-0",
            chosen > 0 && "border-foreground bg-foreground text-background hover:bg-foreground/90 hover:text-background",
          )}
        >
          <SlidersHorizontal className="size-4" />
          {chosen > 0 && (
            <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full border border-foreground bg-background px-1 text-xs font-bold text-foreground tabular-nums">
              {chosen}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="max-h-(--radix-popover-content-available-height) w-88 max-w-[calc(100vw-2rem)] space-y-4 overflow-y-auto rounded-xl"
      >
        {children}
        {onClear && (
          <Button variant="outline" size="touch" onClick={onClear} className="w-full">
            Clear all filters
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
