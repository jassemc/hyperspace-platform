import type { ReactNode } from "react"
import { type LucideIcon, Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"

const shape = "[clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]"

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
        shape,
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}

/** Anything that is not a person, as the same hexagon with an icon. */
export function IconHexagon({ icon: Icon, className }: Readonly<{ icon: LucideIcon; className?: string }>) {
  return (
    <span aria-hidden="true" className={cn("grid shrink-0 place-items-center bg-tint", shape, className)}>
      <Icon className="size-5 md:size-7" />
    </span>
  )
}

/** One hexagon a credit, on the blue band: white when left, faint when used. */
export function CreditHexagons({ left, of }: Readonly<{ left: number; of: number }>): ReactNode {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-1.5 py-1.5">
      {Array.from({ length: of }, (_, index) => (
        <span key={index} className={cn("h-8 w-7", shape, index < left ? "bg-white" : "bg-white/35")} />
      ))}
    </span>
  )
}

/** One hexagon for them all, on the blue band before the figure: faint when none is left. */
export function CreditHexagon({ left }: Readonly<{ left: number }>) {
  return (
    <span
      aria-hidden="true"
      className={cn("mr-2 inline-block h-[1.05em] w-[0.92em] align-[-0.16em]", shape, left > 0 ? "bg-white" : "bg-white/35")}
    />
  )
}

/** Too many credits for a hexagon each, on the blue band: how much of them is left, in white. */
export function CreditBar({ left, of }: Readonly<{ left: number; of: number }>) {
  return (
    <span aria-hidden="true" className="my-2.5 block h-2 max-w-56 overflow-hidden rounded-full bg-white/35">
      <span className="block h-full rounded-full bg-white" style={{ width: `${(left / of) * 100}%` }} />
    </span>
  )
}

/** Credits on white: added ones blue with a plus, used ones faint with a minus. A pile overlaps, and its front one has the sign. */
export function CreditPile({ count, used, piled }: Readonly<{ count: number; used: boolean; piled: boolean }>) {
  const Sign = used ? Minus : Plus
  return (
    <span aria-hidden="true" className={cn("flex", piled ? "-space-x-3" : "gap-0.5")}>
      {Array.from({ length: count }, (_, index) => (
        <span key={index} className={cn("grid h-7 w-6.25 place-items-center bg-background", shape)}>
          <span
            className={cn(
              "grid h-6 w-5.5 place-items-center",
              shape,
              used ? "bg-primary/35 text-foreground" : "bg-primary text-primary-foreground",
            )}
          >
            {(!piled || index === count - 1) && <Sign className="size-3" strokeWidth={3.5} />}
          </span>
        </span>
      ))}
    </span>
  )
}
