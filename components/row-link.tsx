import type { ComponentProps } from "react"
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
