import type { ReactNode } from "react"

/** Names a value of a stacked row, once its column heading is gone. */
export function StackedLabel({ children }: Readonly<{ children: ReactNode }>) {
  return <span className="hidden text-muted-foreground @max-2xl:inline">{children} </span>
}

/** An empty cell. A stacked row has no column to keep, so it shows nothing. */
export function NoValue() {
  return <span className="text-muted-foreground @max-2xl:hidden">-</span>
}
