"use client"

import type { ReactNode } from "react"
import { Loader2, MoreHorizontal } from "lucide-react"
import { panelIconButton } from "@/components/beside/panel"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

/**
 * The "⋯" of a record. Not modal: a modal menu that hands off to a dialog can
 * leave the whole page unclickable once the dialog closes.
 */
export function RecordMenu({
  label,
  busy = false,
  head = false,
  onPanel = false,
  children,
}: Readonly<{
  label: string
  busy?: boolean
  /** At the top of a page: larger dots that end where the page does, as on the head of a details panel. */
  head?: boolean
  /** On the blue head of a details panel. */
  onPanel?: boolean
  children: ReactNode
}>) {
  const icon = head || onPanel ? "size-5" : "size-4"
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "size-11 shrink-0",
            head && "-mr-3 rounded-lg data-[state=open]:bg-accent",
            onPanel && cn(panelIconButton, "text-white hover:text-white"),
          )}
          disabled={busy}
        >
          {busy ? <Loader2 className={cn(icon, "animate-spin")} /> : <MoreHorizontal className={icon} />}
          <span className="sr-only">Open actions for {label}</span>
        </Button>
      </DropdownMenuTrigger>
      {/* On a phone the panel is a sheet, which turns off clicks on all that is drawn outside it. */}
      <DropdownMenuContent align="end" className={cn(onPanel && "pointer-events-auto")}>
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
