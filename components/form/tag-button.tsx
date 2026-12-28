import type { LucideIcon } from "lucide-react"
import { NamedIcon } from "@/components/named-icon"
import { cn } from "@/lib/utils"
import { focusRing } from "./form-section"

/** One thing to have or not: its drawing, its name and, in grey, what it costs. A click puts it on or takes it off. */
export function TagButton({
  name,
  icon,
  mark: Mark,
  detail,
  on,
  onToggle,
}: Readonly<{
  name: string
  icon?: string | null
  /** Drawn in place of `icon`. */
  mark?: LucideIcon
  detail?: string
  on: boolean
  onToggle: () => void
}>) {
  const drawing = cn("size-4.5 shrink-0", !on && "text-primary")
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-left transition-colors",
        on ? "border-primary bg-primary font-semibold text-primary-foreground" : "hover:bg-accent",
        focusRing,
      )}
    >
      {Mark ? <Mark aria-hidden strokeWidth={1.7} className={drawing} /> : <NamedIcon icon={icon} className={drawing} />}
      <span className="min-w-0 py-1">
        <span className={cn(detail && "mr-2")}>{name}</span>
        {detail && <span className={cn("inline-block whitespace-nowrap text-sm font-normal", !on && "text-muted-foreground")}>{detail}</span>}
      </span>
    </button>
  )
}
