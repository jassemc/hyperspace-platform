import type { ReactNode } from "react"
import { PersonHexagon } from "@/components/hexagon"

/** One line of a list of Today: who, what about them, and the one thing to do. On a phone the detail goes under the name. */
export function TodayRow({
  name,
  title,
  detail,
  action,
}: Readonly<{ name: string; title: ReactNode; detail: ReactNode; action?: ReactNode }>) {
  return (
    <li className="flex min-h-13 items-center gap-3 border-b py-1">
      <PersonHexagon name={name} className="h-9 w-8 text-xs" />
      <div className="min-w-0 flex-1 gap-x-4 @lg:grid @lg:grid-cols-[2fr_3fr] @lg:items-center">
        <div className="font-semibold wrap-anywhere">{title}</div>
        <div className="text-sm text-muted-foreground wrap-anywhere">{detail}</div>
      </div>
      {action && <div className="-mr-2.5 flex shrink-0 justify-end @lg:min-w-34">{action}</div>}
    </li>
  )
}

/** The look of what a row offers: quiet until it is pointed at, and still large enough for a finger. */
export const rowAction = { variant: "ghost", size: "touch", className: "px-2.5 text-sm font-semibold text-primary hover:text-primary" } as const
