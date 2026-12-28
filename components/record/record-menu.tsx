"use client"

import type { ReactNode } from "react"
import { Loader2, MoreHorizontal } from "lucide-react"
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
  children,
}: Readonly<{
  label: string
  busy?: boolean
  /** At the top of a page: larger dots that end where the page does, as on the head of a details panel. */
  head?: boolean
  children: ReactNode
}>) {
  const icon = head ? "size-5" : "size-4"
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("size-11 shrink-0", head && "-mr-3 rounded-lg data-[state=open]:bg-accent")}
          disabled={busy}
        >
          {busy ? <Loader2 className={cn(icon, "animate-spin")} /> : <MoreHorizontal className={icon} />}
          <span className="sr-only">Open actions for {label}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  )
}
