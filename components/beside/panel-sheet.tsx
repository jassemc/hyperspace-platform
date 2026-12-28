"use client"

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

/** What stands in for a panel until its record is there, or when it never comes. */
export function PanelPending({
  noun,
  failed,
  inSheet,
  onClose,
}: Readonly<{ noun: string; failed: boolean; inSheet: boolean; onClose: () => void }>) {
  if (!failed) return <Skeleton className="h-96 w-full rounded-xl" />
  return (
    <div className="rounded-xl bg-accent p-5">
      {inSheet && <SheetTitle className="capitalize">{noun}</SheetTitle>}
      <p className="pb-3">Could not open this {noun}. It may no longer exist.</p>
      <Button variant="outline" size="touch" onClick={onClose}>
        Close
      </Button>
    </div>
  )
}

/** A panel over the page, where there is no room beside it. */
export function PanelSheet({
  noun,
  state,
  onClose,
  children,
}: Readonly<{
  noun: string
  state: "loading" | "failed" | "ready"
  onClose: () => void
  children: ReactNode
}>) {
  return (
    <Sheet open onOpenChange={(next) => !next && onClose()}>
      <SheetContent
        aria-describedby={undefined}
        // Reading starts at the name, not at the first thing that can be changed.
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const sheet = event.currentTarget as HTMLElement
          ;(sheet.querySelector<HTMLElement>("h2[tabindex]") ?? sheet).focus()
        }}
        className={cn(
          "w-full gap-0 overflow-y-auto sm:max-w-md [&>button:last-child]:top-3 [&>button:last-child]:right-3 [&>button:last-child]:flex [&>button:last-child]:size-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:opacity-100",
          // The close button sits on the blue head once the record is there.
          state === "ready" && "[&>button:last-child]:text-white",
        )}
      >
        {state === "loading" && <SheetTitle className="sr-only capitalize">{noun}</SheetTitle>}
        {children}
      </SheetContent>
    </Sheet>
  )
}
