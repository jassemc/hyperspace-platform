import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** The same colours for every record: what is well, promised, waiting, wrong, or over. */
export const STATUS_TONES = {
  good: "bg-free-tint text-free",
  coming: "bg-later-tint text-later",
  waiting: "bg-soon-tint text-soon",
  bad: "bg-taken-tint text-taken",
  off: "bg-slate-200 text-slate-700",
  /** Says what something is rather than how it stands. */
  plain: "bg-secondary text-primary",
}

export type StatusTone = keyof typeof STATUS_TONES

/** How a record stands, as a coloured tag. The word says it too. */
export function StatusTag({
  tone,
  className,
  children,
}: Readonly<{ tone: StatusTone; className?: string; children: ReactNode }>) {
  return (
    <span
      className={cn(
        "inline-block shrink-0 rounded-full px-3 py-0.5 text-sm font-bold whitespace-nowrap",
        STATUS_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
