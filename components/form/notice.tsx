import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Something staff should know before they save. It stops nothing. */
export function Notice({ warn = true, children }: Readonly<{ warn?: boolean; children: ReactNode }>) {
  return (
    <p role="status" className={cn("rounded-lg px-3.5 py-2.5", warn ? "bg-soon-tint font-semibold text-soon" : "bg-secondary")}>
      {children}
    </p>
  )
}
