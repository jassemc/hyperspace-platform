import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Cuts anything into the logo's hexagon. */
export const hexagon = "[clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase()

/** A person, as the logo's hexagon with their initials. */
export function PersonHexagon({ name, className }: Readonly<{ name: string; className?: string }>) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid h-12.5 w-11 shrink-0 place-items-center bg-tint text-[0.9375rem] font-extrabold",
        hexagon,
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}

/** One hexagon a credit, on the blue band: white when left, faint when used. */
export function CreditHexagons({ left, of }: Readonly<{ left: number; of: number }>): ReactNode {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-1.5 py-1.5">
      {Array.from({ length: of }, (_, index) => (
        <span key={index} className={cn("h-8 w-7", hexagon, index < left ? "bg-white" : "bg-white/35")} />
      ))}
    </span>
  )
}
