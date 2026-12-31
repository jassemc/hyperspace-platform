import { ArrowUpRight } from "lucide-react"
import { cn } from "@/lib/utils"

/** The round arrow of a card that opens something. The link itself is the title, stretched over the card. */
export function CardArrow({ className }: Readonly<{ className?: string }>) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "-mt-1 -mr-1 flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors group-hover/stat:border-primary group-hover/stat:bg-primary group-hover/stat:text-primary-foreground md:size-9",
        className,
      )}
    >
      <ArrowUpRight className="size-4" />
    </span>
  )
}

/** A figure in bold with its unit in light type. A name has no unit: it stays whole. */
export function BigFigure({ children: text }: Readonly<{ children: string }>) {
  const [, figure, unit] = /^([+\-\u2212]?\d\S*)( .+)$/.exec(text) ?? []
  if (!figure) return text
  return (
    <>
      {figure}
      <span className="font-light">{unit}</span>
    </>
  )
}
