import type { ComponentProps, MouseEvent } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"

/** The first cell of a row: what opens the record. */
const rowLink =
  "rounded-sm text-left font-bold text-foreground underline-offset-3 hover:text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground"

export function RowLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link prefetch={false} className={cn(rowLink, className)} {...props} />
}

/** For a record that opens over the list and has no page of its own. */
export function RowButton({ className, ...props }: ComponentProps<"button">) {
  return <button type="button" className={cn(rowLink, "cursor-pointer", className)} {...props} />
}

/** A new tab or window is the browser's to open. */
const opensElsewhere = (event: MouseEvent) => event.metaKey || event.ctrlKey || event.shiftKey || event.altKey

/** For a record that opens beside the list: a real link, answered without loading the page. */
export function RowOpener({
  id,
  onOpen,
  ...props
}: Omit<ComponentProps<typeof Link>, "id" | "onClick"> & { id: string; onOpen: () => void }) {
  return (
    <RowLink
      data-opens={id}
      onClick={(event) => {
        if (opensElsewhere(event)) return
        event.preventDefault()
        onOpen()
      }}
      {...props}
    />
  )
}
